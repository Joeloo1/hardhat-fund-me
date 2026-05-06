// test/unit/FundMe.test.ts
import { assert, expect } from "chai";
import hre from "hardhat";
import { ethers } from "ethers";
import { FundMe, MockV3Aggregator } from "../../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("FundMe", function () {
  let fundMe: FundMe;
  let mockV3Aggregator: MockV3Aggregator;
  let deployer: SignerWithAddress;
  let connection: any;

  const SEND_VALUE = ethers.parseEther("0.1");
  const DECIMALS = 8;
  const INITIAL_ANSWER = 200000000000; // $2000

  // ─── Shared deploy logic (mirrors your deploy script) ─────────────
  async function deployContracts() {
    connection = await hre.network.create();
    const { ethers } = connection;

    const signers = await ethers.getSigners();
    deployer = signers[0];

    // Deploy mock
    const MockV3AggregatorFactory = await ethers.getContractFactory(
      "MockV3Aggregator",
    );
    mockV3Aggregator = await MockV3AggregatorFactory.deploy(
      DECIMALS,
      INITIAL_ANSWER,
    );
    await mockV3Aggregator.waitForDeployment();

    // Deploy FundMe with mock address
    const FundMeFactory = await ethers.getContractFactory("FundMe");
    fundMe = await FundMeFactory.deploy(await mockV3Aggregator.getAddress());
    await fundMe.waitForDeployment();
  }

  beforeEach(async () => {
    await deployContracts();
  });

  // ─── Constructor ───────────────────────────────────────────────────
  describe("constructor", function () {
    it("sets the priceFeed address correctly", async () => {
      const response = await fundMe.s_priceFeed();
      assert.equal(response, await mockV3Aggregator.getAddress());
    });

    it("sets the owner to the deployer", async () => {
      const owner = await fundMe.i_owner();
      assert.equal(owner, deployer.address);
    });
  });

  // ─── fund() ────────────────────────────────────────────────────────
  describe("fund", function () {
    it("reverts if not enough ETH is sent", async () => {
      await expect(fundMe.fund({ value: 0 })).to.be.revertedWith(
        "don't send enough ETH",
      );
    });

    it("updates the funder's amount funded", async () => {
      await fundMe.fund({ value: SEND_VALUE });
      const amount = await fundMe.addressToAmountFunded(deployer.address);
      assert.equal(amount.toString(), SEND_VALUE.toString());
    });

    it("adds the funder to the funders array", async () => {
      await fundMe.fund({ value: SEND_VALUE });
      const funder = await fundMe.funders(0);
      assert.equal(funder, deployer.address);
    });
  });

  // ─── withdraw() ────────────────────────────────────────────────────
  describe("withdraw", function () {
    beforeEach(async () => {
      await fundMe.fund({ value: SEND_VALUE });
    });

    it("reverts with NotOwner when called by non-owner", async () => {
      const { ethers } = connection;
      const attacker: SignerWithAddress = (await ethers.getSigners())[1];
      await expect(
        fundMe.connect(attacker).withdraw(),
      ).to.be.revertedWithCustomError(fundMe, "NotOwner");
    });

    it("withdraws ETH from a single funder correctly", async () => {
      const { ethers } = connection;
      const fundMeAddress = await fundMe.getAddress();

      const contractBalanceBefore = await ethers.provider.getBalance(
        fundMeAddress,
      );
      const ownerBalanceBefore = await ethers.provider.getBalance(
        deployer.address,
      );

      const txResponse = await fundMe.withdraw();
      const txReceipt = await txResponse.wait(1);
      const gasCost = txReceipt!.gasUsed * txReceipt!.gasPrice;

      const contractBalanceAfter = await ethers.provider.getBalance(
        fundMeAddress,
      );
      const ownerBalanceAfter = await ethers.provider.getBalance(
        deployer.address,
      );

      assert.equal(contractBalanceAfter, 0n);
      assert.equal(
        ownerBalanceBefore + contractBalanceBefore,
        ownerBalanceAfter + gasCost,
      );
    });

    it("resets all funders amounts to zero after withdraw", async () => {
      const { ethers } = connection;
      const accounts = await ethers.getSigners();

      for (let i = 1; i < 6; i++) {
        await fundMe.connect(accounts[i]).fund({ value: SEND_VALUE });
      }

      await fundMe.withdraw();

      for (let i = 1; i < 6; i++) {
        const amount = await fundMe.addressToAmountFunded(accounts[i].address);
        assert.equal(amount, 0n);
      }
    });

    it("resets the funders array after withdraw", async () => {
      await fundMe.withdraw();
      await expect(fundMe.funders(0)).to.be.revertedWithoutReason();
    });

    it("withdraws correctly with multiple funders", async () => {
      const { ethers } = connection;
      const accounts = await ethers.getSigners();
      const fundMeAddress = await fundMe.getAddress();

      for (let i = 1; i < 6; i++) {
        await fundMe.connect(accounts[i]).fund({ value: SEND_VALUE });
      }

      const contractBalanceBefore = await ethers.provider.getBalance(
        fundMeAddress,
      );
      const ownerBalanceBefore = await ethers.provider.getBalance(
        deployer.address,
      );

      const txResponse = await fundMe.withdraw();
      const txReceipt = await txResponse.wait(1);
      const gasCost = txReceipt!.gasUsed * txReceipt!.gasPrice;

      assert.equal(await ethers.provider.getBalance(fundMeAddress), 0n);
      assert.equal(
        ownerBalanceBefore + contractBalanceBefore,
        (await ethers.provider.getBalance(deployer.address)) + gasCost,
      );
    });
  });

  // ─── receive / fallback ────────────────────────────────────────────
  describe("receive and fallback", function () {
    it("routes plain ETH transfer to fund()", async () => {
      await deployer.sendTransaction({
        to: await fundMe.getAddress(),
        value: SEND_VALUE,
      });
      const amount = await fundMe.addressToAmountFunded(deployer.address);
      assert.equal(amount.toString(), SEND_VALUE.toString());
    });

    it("routes call with data to fund()", async () => {
      await deployer.sendTransaction({
        to: await fundMe.getAddress(),
        value: SEND_VALUE,
        data: "0x1234",
      });
      const amount = await fundMe.addressToAmountFunded(deployer.address);
      assert.equal(amount.toString(), SEND_VALUE.toString());
    });
  });
});
