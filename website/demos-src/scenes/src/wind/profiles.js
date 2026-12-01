// Camber and thickness are fractions of the chord. The coefficients and stall
// angles are illustrative response curves for the three teaching models.
export const profiles=[
  {value:0,label:'Symmetric',camber:0,camberPosition:.4,thickness:.12,zeroLift:0,stall:13,slope:.097,baseDrag:.011},
  {value:1,label:'Cambered',camber:.04,camberPosition:.4,thickness:.12,zeroLift:-3,stall:16,slope:.095,baseDrag:.013},
  {value:2,label:'Thick',camber:0,camberPosition:.4,thickness:.20,zeroLift:0,stall:15,slope:.091,baseDrag:.019}
]
