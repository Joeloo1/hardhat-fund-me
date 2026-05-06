import hre from "hardhat";

async function main() {
  // In Hardhat 3, we must explicitly create a connection to the network
  const connection = await hre.network.create();
  const { ethers } = connection;
  const networkName = connection.networkName;

  const [deployer] = await ethers.getSigners();
  console.log("----------------------------------------------------");
  console.log(`Deploying contracts with the account: ${deployer.address}`);
  console.log(`Target Network: ${networkName}`);

  let priceFeedAddress: string;

  // If we are on a local development network, we need to deploy mocks!
  if (networkName === "hardhat" || networkName === "localhost") {
    console.log("Local network detected! Deploying mocks...");

    const DECIMALS = 8;
    const INITIAL_ANSWER = 200000000000; // $2000 ETH price

    const MockV3Aggregator = await ethers.getContractFactory(
      "MockV3Aggregator",
    );
    const mockV3Aggregator = await MockV3Aggregator.deploy(
      DECIMALS,
      INITIAL_ANSWER,
    );
    await mockV3Aggregator.waitForDeployment();

    priceFeedAddress = await mockV3Aggregator.getAddress();
    console.log(`MockV3Aggregator deployed to: ${priceFeedAddress}`);
  } else {
    // For public networks like Sepolia
    const networkConfig: { [key: string]: { priceFeed: string } } = {
      sepolia: {
        priceFeed: "0x694AA1769357215DE4FAC081bf1f309aDC325306",
      },
    };

    priceFeedAddress = networkConfig[networkName]?.priceFeed;
    if (!priceFeedAddress) {
      throw new Error(
        `No price feed address found for network: ${networkName}`,
      );
    }
  }

  console.log(`Using Price Feed address: ${priceFeedAddress}`);

  const FundMe = await ethers.getContractFactory("FundMe");
  console.log("Deploying FundMe...");
  const fundMe = await FundMe.deploy(priceFeedAddress);

  await fundMe.waitForDeployment();

  const address = await fundMe.getAddress();
  console.log("FundMe deployed to:", address);

  // Automatic Verification for public networks
  if (
    networkName !== "hardhat" &&
    networkName !== "localhost" &&
    hre.tasks.getTask("verify")
  ) {
    console.log("Waiting for block confirmations...");
    // Wait for a few block confirmations to ensure Etherscan has indexed the contract
    const BLOCK_CONFIRMATIONS = 6;
    const deployTx = fundMe.deploymentTransaction();
    if (deployTx) {
      await deployTx.wait(BLOCK_CONFIRMATIONS);
    }

    console.log(`Verifying contract on Etherscan at ${address}...`);
    try {
      // In Hardhat 3, we trigger tasks through the task manager
      await hre.tasks.getTask("verify").run({
        address: address,
        constructorArgs: [priceFeedAddress],
      });
      console.log("Verification successful!");
    } catch (e: any) {
      if (e.message.toLowerCase().includes("already verified")) {
        console.log("Already verified!");
      } else {
        console.error("Verification failed:", e);
      }
    }
  }

  console.log("----------------------------------------------------");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
