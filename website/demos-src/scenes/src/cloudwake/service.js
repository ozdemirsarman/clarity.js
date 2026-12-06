export const menu=[
 {en:'Salmon nigiri',tr:'Somon nigiri',short:['Salmon','Somon']},
 {en:'Tamago nigiri',tr:'Tamago nigiri',short:['Tamago','Tamago']},
 {en:'Cucumber maki',tr:'Salatalık maki',short:['Maki','Maki']},
]
export const passengers=[
 {name:'Aki',role:['Mail pilot','Posta pilotu']},
 {name:'Nao',role:['Mapmaker','Haritacı']},
 {name:'Lune',role:['Astronomer','Gökbilimci']},
]
const menus=[[0,1,2],[2,0,1],[1,2,0],[0,2,1],[1,0,2],[2,1,0]]
export function requested(round,served){
 return served>=passengers.length?-1:menus[(round-1)%menus.length][served]
}
