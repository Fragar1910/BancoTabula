# Banco Tabula · Crédito 24/7 con fondo monetario tokenizado

Demo del capstone MERGE (DeFi e infraestructura on-chain institucional). Banco Tabula es ficticio.

| Carpeta | Contenido |
|---|---|
| `specs/` | `SPEC.md` (especificación) y `diagramas/` (Mermaid + SVG + PNG) |
| `web/` | Frontend Next.js para Vercel: landing, botón de demo, conexión de billeteras (RainbowKit) |
| `web3/` | Contratos Solidity (Foundry): token BTMF, EURd, NAVOracle, IdentityRegistry, CollateralLendingPool, DemoOnboarding |

## Arranque rápido

```bash
# Contratos
cd web3
forge build && forge test -vv
anvil &                                   # red local
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  forge script script/Deploy.s.sol:Deploy --rpc-url http://127.0.0.1:8545 --broadcast
./update-abi.sh 31337

# Web
cd ../web
npm install
npm run dev        # http://localhost:3000
```

Despliegue en Amoy y Vercel: ver `specs/SPEC.md`, sección 9.

## Subir a GitHub y desplegar en Vercel

```bash
cd web_capstone_merge
git init -b main && git add . && git commit -m "Demo Banco Tabula: contratos, web y especificaciones"
git remote add origin https://github.com/<tu-usuario>/banco-tabula-colateral-demo.git
git push -u origin main
```

Vercel → Add New → Project → importa el repositorio → **Root Directory: `web`** → Framework: Next.js →
variables `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` (opcional) y `NEXT_PUBLIC_AMOY_RPC_URL` (opcional) → Deploy.
Cada vez que ejecutes `./update-abi.sh 80002` y hagas push, Vercel vuelve a desplegar con las nuevas direcciones.
