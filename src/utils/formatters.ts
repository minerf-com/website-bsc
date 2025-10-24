// Helper functions for formatting blockchain data

export const formatHashrate = (hashrate: bigint) => {
  const hashrateNum = Number(hashrate);
  if (hashrateNum >= 1e9) {
    return { value: (hashrateNum / 1e9).toFixed(2), unit: 'GH/s' };
  } else if (hashrateNum >= 1e6) {
    return { value: (hashrateNum / 1e6).toFixed(2), unit: 'MH/s' };
  } else if (hashrateNum >= 1e3) {
    return { value: (hashrateNum / 1e3).toFixed(2), unit: 'KH/s' };
  }
  return { value: hashrateNum.toString(), unit: 'H/s' };
};

export const formatBlocksUntilHalving = (blocks: bigint) => {
  return Number(blocks).toLocaleString();
};

export const formatPowerConsumption = (power: bigint) => {
  const powerNum = Number(power);
  if (powerNum >= 1e9) {
    return { value: (powerNum / 1e9).toFixed(2), unit: 'GW' };
  } else if (powerNum >= 1e6) {
    return { value: (powerNum / 1e6).toFixed(2), unit: 'MW' };
  } else if (powerNum >= 1e3) {
    return { value: (powerNum / 1e3).toFixed(2), unit: 'KW' };
  }
  return { value: powerNum.toString(), unit: 'W' };
};

export const formatTokenAmount = (amount: bigint, decimals: number = 18) => {
  const amountNum = Number(amount) / Math.pow(10, decimals);
  
  if (amountNum >= 1e9) {
    return { value: (amountNum / 1e9).toFixed(2).replace(/\.?0+$/, ''), unit: 'B' };
  } else if (amountNum >= 1e6) {
    return { value: (amountNum / 1e6).toFixed(2).replace(/\.?0+$/, ''), unit: 'M' };
  } else if (amountNum >= 1e3) {
    return { value: (amountNum / 1e3).toFixed(2).replace(/\.?0+$/, ''), unit: 'K' };
  } else if (amountNum >= 1) {
    // For numbers >= 1, show up to 3 decimal places but remove trailing zeros
    return { value: amountNum.toFixed(3).replace(/\.?0+$/, ''), unit: '' };
  } else if (amountNum >= 0.0000001) {
    // For numbers between 0.01 and 1, show up to 4 decimal places but remove trailing zeros
    return { value: amountNum.toFixed(8).replace(/\.?0+$/, ''), unit: '' };
  } else if (amountNum > 0) {
    // For very small numbers, show up to 4 significant digits
    const str = amountNum.toFixed(10);
    const match = str.match(/^0\.0*[1-9]\d{0,3}/);
    return { value: match ? match[0] : amountNum.toFixed(10).replace(/\.?0+$/, ''), unit: '' };
  } else {
    return { value: '0', unit: '' };
  }
};

// Helper function to extract and format contract errors
export const formatContractError = (error: Error | null): string | null => {
  if (!error?.message) return null;
  
  // Look for custom error pattern like "Error: CustomErrorName()"
  const customErrorMatch = error.message.match(/Error:\s*(\w+)\(\)/);
  if (customErrorMatch) {
    const errorName = customErrorMatch[1];
    // Add spaces before capital letters (except the first one)
    return errorName.replace(/([A-Z])/g, (match, letter, index) => 
      index === 0 ? letter : ` ${letter}`
    );
  }
  
  // Fallback to original message if no custom error found
  return error.message;
};

export const formatSeconds = (sec: BigInt): string => {
  const seconds = Number(sec);
  if (seconds >= 3600) {
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  } else if (seconds >= 60) {
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}
