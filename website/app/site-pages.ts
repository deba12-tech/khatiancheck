export const sections={
 check:{screen:'confirm',title:'Check your khatian',description:'Enter plot area, recorded area and owner shares to check your khatian locally.'},
 maps:{screen:'villages',title:'Village boundary maps',description:'Explore West Bengal administrative village boundaries from the National Water Data Portal alongside OpenStreetMap roads and landmarks.'},
 search:{screen:'search',title:'Search by khatian number',description:'Learn about KhatianCheck’s independent stored-record search and availability.'},
 upload:{screen:'upload',title:'Upload a khatian',description:'Read Bengali and English fields from a khatian photo or PDF and review the extracted values.'},
 about:{screen:'about',title:'About KhatianCheck',description:'Learn how this independent West Bengal khatian checker works.'},
 privacy:{screen:'privacy',title:'Privacy policy',description:'Understand how KhatianCheck handles check values, language preferences, downloads and server-enabled features.'},
 limitations:{screen:'limitations',title:'Limitations and disclaimer',description:'Understand what a consistency check and administrative village map can and cannot establish.'},
 terms:{screen:'terms',title:'Terms of use',description:'Read the conditions for using this independent pilot and its data.'},
 'data-sources':{screen:'sources',title:'Data sources and coverage',description:'Read the sources and limitations of the LGD location directory and village boundary maps.'},
 support:{screen:'support',title:'Help and report an error',description:'Get practical help with location selection and manual land-record checks.'}
} as const;
export type Section=keyof typeof sections;
export type SiteScreen='home'|'result'|typeof sections[Section]['screen'];
