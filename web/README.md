# web · Next.js para Vercel

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

- `/` landing de Banco Tabula · `/demo` botón «Demo automática» (simulación) y pestaña on-chain · `/arquitectura` diagramas.
- Billeteras: RainbowKit (MetaMask, Rabby, Coinbase, WalletConnect). Pon `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` (gratis en cloud.reown.com) para WalletConnect.
- Tras desplegar los contratos: `cd ../web3 && ./update-abi.sh 80002` rellena `src/config/deployed-addresses.json` y activa la pestaña on-chain.

## Vercel

New Project → importa el repo → Root Directory `web` → Framework Next.js → variable `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` → Deploy.
