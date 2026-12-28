import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import KhatianApp from '../khatian-app';
import {sections,type Section} from '../site-pages';
export const dynamicParams=false;
export function generateStaticParams(){return Object.keys(sections).map(section=>({section}))}
function pageFor(section:string){if(!Object.hasOwn(sections,section))notFound();return sections[section as Section]}
export async function generateMetadata({params}:{params:Promise<{section:string}>}):Promise<Metadata>{
 const page=pageFor((await params).section);
 const title=page.title+' | KhatianCheck';
 return {title,description:page.description,openGraph:{title,description:page.description,siteName:'KhatianCheck',type:'website',images:[{url:'/brand/social-share.png?v=9',width:1200,height:630}]},twitter:{card:'summary_large_image',title,description:page.description,images:['/brand/social-share.png?v=9']}};
}
export default async function SectionPage({params}:{params:Promise<{section:string}>}){
 const page=pageFor((await params).section);return <KhatianApp initialScreen={page.screen}/>;
}
