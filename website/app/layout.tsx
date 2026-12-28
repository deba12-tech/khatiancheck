import type {Metadata} from 'next';
import 'leaflet/dist/leaflet.css';
import './globals.css';

const preview=process.env.NEXT_PUBLIC_STATIC_PREVIEW==='1';
const origin=process.env.NEXT_PUBLIC_SITE_URL||(preview?'https://khatiancheck-wb-pilot.pebblychart16.chatgpt.site':'http://localhost:3000');
const title='KhatianCheck | West Bengal land record checker';
const description=preview
 ? 'Read a khatian photo or PDF on your device and check shares, plot area and duplicate dag numbers privately in your browser. Explore real West Bengal administrative village maps. No live government record lookup.'
 : 'Check West Bengal khatian shares and area, review uploaded records, search the independent pilot database, and explore administrative village maps.';
export const metadata:Metadata={
 metadataBase:new URL(origin),
 title,description,applicationName:'KhatianCheck',
 icons:{icon:[{url:'/brand/mark.svg?v=9',type:'image/svg+xml'},{url:'/favicon.ico?v=9',sizes:'16x16 32x32 48x48 64x64'}],apple:{url:'/apple-touch-icon.png?v=9',sizes:'180x180',type:'image/png'}},
 openGraph:{type:'website',siteName:'KhatianCheck',title,description,images:[{url:'/brand/social-share.png?v=9',width:1200,height:630,alt:'KhatianCheck: check your khatian, with Matigara administrative village outlines'}]},
 twitter:{card:'summary_large_image',title,description,images:['/brand/social-share.png?v=9']},
};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
