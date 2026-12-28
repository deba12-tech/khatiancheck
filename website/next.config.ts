import type {NextConfig} from 'next';
const config:NextConfig={output:'export',trailingSlash:true,images:{unoptimized:true},poweredByHeader:false,env:{NEXT_PUBLIC_STATIC_PREVIEW:'1'}};
export default config;
