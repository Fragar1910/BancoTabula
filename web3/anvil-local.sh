#!/bin/bash
# Demo en local: arranca Anvil, despliega los contratos y conecta la web con la red 31337.
# Uso: ./anvil-local.sh        (deja Anvil corriendo; Ctrl+C para pararlo)
set -e
cd "$(dirname "$0")"

# Cuenta 0 de Anvil (clave pública y conocida: SOLO para la red local)
ANVIL_PK=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

if ! command -v anvil >/dev/null; then
  echo "❌ Falta Foundry. Instálalo con: curl -L https://foundry.paradigm.xyz | bash && foundryup"; exit 1
fi

if ! curl -s -X POST -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}' http://127.0.0.1:8545 >/dev/null; then
  echo "🚀 Arrancando Anvil (chainId 31337) en segundo plano… log en anvil.log"
  anvil --chain-id 31337 > anvil.log 2>&1 &
  ANVIL_PID=$!
  trap "kill $ANVIL_PID 2>/dev/null" EXIT
  sleep 2
fi

echo "📦 Desplegando contratos de Banco Tabula en Anvil…"
PRIVATE_KEY=$ANVIL_PK NAV_HEARTBEAT=604800 \
  forge script script/Deploy.s.sol:Deploy --rpc-url http://127.0.0.1:8545 --broadcast

echo "🔗 Copiando ABIs y direcciones a la web…"
./update-abi.sh 31337

cat <<MSG

✅ Listo. Ahora, en otra terminal:
   cd ../web && npm install && npm run dev      → http://localhost:3000/demo (pestaña On-chain)

MetaMask:
   Red: nombre "Anvil", RPC http://127.0.0.1:8545, chainId 31337, símbolo ETH
   Importa la cuenta 1 de Anvil (cliente de prueba, 10.000 ETH):
   0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d

Si reinicias Anvil: vuelve a ejecutar este script y en MetaMask
   Ajustes → Avanzado → "Borrar datos de actividad" (resetea el nonce).
MSG

if [ -n "$ANVIL_PID" ]; then
  echo "Anvil sigue corriendo (Ctrl+C para pararlo)…"; wait $ANVIL_PID
fi
