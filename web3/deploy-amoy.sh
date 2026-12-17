#!/bin/bash
# Despliega y verifica la demo en Polygon Amoy (80002) y copia ABIs y direcciones a la web.
# Requiere web3/.env con PRIVATE_KEY (billetera SOLO de testnet), AMOY_RPC_URL y ETHERSCAN_API_KEY.
# La clave nunca se imprime: se lee del .env local, que está en .gitignore.
set -euo pipefail
cd "$(dirname "$0")"

[ -f .env ] || { echo "❌ Falta web3/.env (cp .env.example .env y rellénalo)"; exit 1; }
set -a; source .env; set +a
: "${PRIVATE_KEY:?Falta PRIVATE_KEY en .env}"
: "${AMOY_RPC_URL:=https://polygon-amoy-bor-rpc.publicnode.com}"
export AMOY_RPC_URL

[ "$(cast chain-id --rpc-url "$AMOY_RPC_URL")" = "80002" ] || { echo "❌ El RPC no es Polygon Amoy"; exit 1; }

DEPLOYER=$(cast wallet address --private-key "$PRIVATE_KEY")
BAL_WEI=$(cast balance "$DEPLOYER" --rpc-url "$AMOY_RPC_URL")
GAS_PRICE=$(cast gas-price --rpc-url "$AMOY_RPC_URL")
# El despliegue completo consume ~9,4 M de gas; se pide un 30 % de margen.
NEED_WEI=$(python3 -c "print(int(9_400_000 * $GAS_PRICE * 1.3))")
echo "Desplegador: $DEPLOYER"
echo "Saldo:       $(cast from-wei "$BAL_WEI") POL"
echo "Necesario:   ~$(cast from-wei "$NEED_WEI") POL (gas a $(cast from-wei "$GAS_PRICE" gwei) gwei)"
if python3 -c "import sys; sys.exit(0 if $BAL_WEI >= $NEED_WEI else 1)"; then :; else
  echo "❌ Saldo insuficiente. Consigue POL de Amoy y vuelve a ejecutar."; exit 1
fi

VERIFY=()
if [ -n "${ETHERSCAN_API_KEY:-}" ]; then VERIFY=(--verify --delay 15 --retries 10); else echo "⚠️  Sin ETHERSCAN_API_KEY: se despliega sin verificar"; fi

forge test
forge script script/Deploy.s.sol:Deploy --rpc-url amoy --broadcast --slow "${VERIFY[@]}"
./update-abi.sh 80002
# Rellena la tabla de direcciones de los README con enlaces al explorador
node -e '
const fs=require("fs"); const d=JSON.parse(fs.readFileSync("deployments/80002.json","utf8"));
for (const f of ["../README.md","../README.es.md"]) {
  let s=fs.readFileSync(f,"utf8");
  for (const [k,v] of Object.entries(d)) if (k!=="chainId") s=s.replaceAll("_ADDR_"+k+"_","[`"+v+"`](https://amoy.polygonscan.com/address/"+v+"#code)");
  fs.writeFileSync(f,s);
}'
echo "✅ Hecho. Direcciones en deployments/80002.json y web/src/config/deployed-addresses.json"
