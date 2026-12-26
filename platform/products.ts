// Product configuration for HOME_BASIC and HOME_COMFORT
// Defined per REQ-2 with required fields and optional coverages
export const products = {
  HOME_BASIC: {
    ratePerThousand: 150,
    minPremium: 6000,
    optionalCoverages: {
      BICYCLE_THEFT: 3600
    }
  },
  HOME_COMFORT: {
    ratePerThousand: 220,
    minPremium: 9000,
    optionalCoverages: {
      BICYCLE_THEFT: 3600,
      GLASS_BREAKAGE: 2400
    }
  }
};

// Validation function for product config (REQ-2)
export function validateProductConfig(product) {
  if (!product.ratePerThousand || !product.minPremium) {
    throw new Error('Missing required product fields');
  }
  if (typeof product.ratePerThousand !== 'number' || 
      typeof product.minPremium !== 'number') {
    throw new Error('Product fields must be numeric');
  }
  return true;
}