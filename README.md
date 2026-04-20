# Hardhat FundMe Project

This is a decentralized fundraising smart contract project built with **Hardhat 3.4.0**. It allows users to fund the contract with ETH based on a minimum USD value, using **Chainlink Price Feeds** to handle real-time conversions.

## Features

- **Multi-Network Support**: Deploy to any network (Hardhat, Localhost, Sepolia, etc.) with automatic price feed address detection.
- **Local Development Mocks**: Includes a `MockV3Aggregator` to simulate Chainlink price feeds during local testing, saving you from spending testnet ETH during development.
- **Automated Verification**: Automatically verifies the contract on **Etherscan** immediately after deployment to public networks.
- **Hardhat 3.x Optimized**: Utilizes the latest Hardhat features, including the new modular configuration and task-based verification API.

---

## Getting Started

### Prerequisites

- [Node.js v22+](https://nodejs.org/)
- [Git](https://git-scm.com/)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/hardhat-fund-me.git
   cd hardhat-fund-me
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Environment Setup

Create a `.env` file in the root directory and add your credentials (see `.env.example` for a template):

```text
SEPOLIA_RPC_URL=your_rpc_url
PRIVATE_KEY=your_private_key
ETHERSCAN_API_KEY=your_etherscan_key
```

---

## Usage

### 1. Local Testing (In-process)
Deploy to the built-in Hardhat network to verify logic instantly:
```bash
npx hardhat run scripts/deploy.ts --network hardhat
```

### 2. Localhost Node
Start a local node in one terminal:
```bash
npx hardhat node
```
Then deploy to it in another terminal:
```bash
npx hardhat run scripts/deploy.ts --network localhost
```

### 3. Sepolia Testnet
Deploy and verify on the Sepolia testnet:
```bash
npx hardhat run scripts/deploy.ts --network sepolia
```

---

## Smart Contracts

- **FundMe.sol**: The main contract handles funding, withdrawals, and price conversions.
- **PriceConverter.sol**: A library that facilitates interaction with Chainlink Oracles.
- **MockV3Aggregator.sol**: Located in `contracts/test/`, used only for local development.

## Technologies Used

- **Hardhat 3.4.0**
- **Solidity 0.8.28**
- **Ethers.js**
- **Chainlink Oracles**

## License
MIT
