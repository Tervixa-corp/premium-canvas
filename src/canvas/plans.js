export {creditPlans,humanPlans,carePlans,creditPacks,productScope} from '../shared/catalog';
export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
export const CREDIT_COST={create:20,edit:10,publish:20,republish:5};
