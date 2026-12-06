# Project MedSupply

**Predict • Plan • Prevent**  
*The Last-Mile Healthcare Crisis: Preventing Essential Medicine Stockouts Before They Happen*

An AI-powered dark-navy medical supply intelligence dashboard built with **Vite + React + Tailwind CSS** to forecast shortages, evaluate FEFO (First-Expired, First-Out) expiry waste risk, and optimize inter-facility medicine redistribution.

## Key Capabilities

- **Live Demand Scenario Simulation**: Toggle between **Normal Demand (1.0x)** and **Outbreak / Monsoon Surge (1.45x)** to recalculate daily burn rates, days-to-stockout, forecast curves, and AI recommendations across the entire network.
- **Predictive Stockout Forecast**: Interactive 14-day multi-line chart (`Today`, `3 Days`, `7 Days`, `14 Days`) for Medicine X, Medicine Y, and Medicine Z with live stockout countdown badges.
- **Facility Inventory Network Map**: Interactive regional facility map distinguishing Surplus hubs (e.g. Facility B - 120 units) and At-Risk clinics (e.g. Facility A - 5 units) with clickable facility stock drawers.
- **Transparent AI Scoring (`src/utils/supplyEngine.js`)**: Pure, documented utilities for Days of Stock Left, FEFO Expiry-Waste Risk, and Optimal Transfer Quantity, surfaced in an expandable **Explain Score** breakdown.
- **Live Smart Redistribution & Impact**: Approve Donor → Receiver transfers to update both facilities' stock live, record an audit log entry, and recalculate Stockout Risk reduction, FEFO waste prevented, and Patient Care continuity.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
