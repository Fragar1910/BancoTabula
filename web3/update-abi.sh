#!/bin/bash
# Compila y copia los ABIs y las direcciones desplegadas al frontend (../web).
# Uso: ./update-abi.sh [chainId]   (80002 = Polygon Amoy, 31337 = Anvil)
set -e
CHAIN_ID=${1:-80002}
forge build
node <<NODE
const fs = require('fs');
const contracts = ['IdentityRegistry','MMFShareToken','EuroStablecoinMock','NAVOracle','CollateralLendingPool','DemoOnboarding'];
const dir = '../web/src/lib/contracts';
fs.mkdirSync(dir, { recursive: true });
for (const c of contracts) {
  const sub = c === 'DemoOnboarding' ? 'DemoOnboarding.sol' : c + '.sol';
  const { abi } = JSON.parse(fs.readFileSync('./out/' + sub + '/' + c + '.json', 'utf8'));
  fs.writeFileSync(dir + '/' + c + '.ts', '// Auto-generado por web3/update-abi.sh. No editar.\nexport const ' + c + 'ABI = ' + JSON.stringify(abi, null, 2) + ' as const;\n');
  console.log('✅ ' + c);
}
const dep = './deployments/${CHAIN_ID}.json';
if (fs.existsSync(dep)) {
  fs.copyFileSync(dep, '../web/src/config/deployed-addresses.json');
  console.log('✅ direcciones de ' + dep);
}
NODE
