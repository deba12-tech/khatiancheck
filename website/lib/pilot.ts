import {z} from 'zod';
import {digits,plotSchema} from './model';
const label=z.string().trim().min(1).max(100).refine(s=>!/[<>\x00-\x1F]/.test(s),'Invalid location label');
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s);return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s&&s<=new Date().toISOString().slice(0,10)},'Invalid date');
const id=z.string().transform(digits).pipe(z.string().regex(/^\d{1,12}(?:\/\d{1,12})?$/));
export const locationSchema=z.object({district:label,district_bn:label,block:label,block_bn:label,mouza:label,mouza_bn:label}).strict();
export const recordImportSchema=z.object({
 action:z.literal('record'),location:locationSchema,khatian:id,recordedOn:date,collectedOn:date,
 sourceKind:z.enum(['manual_portal_copy','consented_document']),
 consentConfirmed:z.literal(true),publicSearch:z.boolean().default(false),allowPlotMap:z.boolean().default(false),
 plots:z.array(plotSchema.strict().extend({shares:z.array(z.object({share:z.number().finite().min(0).max(100),recordedArea:z.number().finite().min(0).max(1e9)}).strict()).min(1).max(100)})).min(1).max(50)
}).strict().refine(r=>r.recordedOn<=r.collectedOn,'Record date must precede collection date').refine(r=>!r.allowPlotMap||r.publicSearch,'Mapped records must permit public lookup');
const pos=z.tuple([z.number().finite().min(-180).max(180),z.number().finite().min(-90).max(90)]);
const ring=z.array(pos).min(4).max(2500).refine(r=>r[0][0]===r.at(-1)![0]&&r[0][1]===r.at(-1)![1],'Ring must be closed').refine(r=>{let area=0;const [x,y]=r[0];for(let i=1;i<r.length;i++)area+=(r[i-1][0]-x)*(r[i][1]-y)-(r[i][0]-x)*(r[i-1][1]-y);return Math.abs(area)>1e-15},'Ring has zero area');
const polygon=z.array(ring).min(1).max(20);
export const geometrySchema=z.discriminatedUnion('type',[z.object({type:z.literal('Polygon'),coordinates:polygon}).strict(),z.object({type:z.literal('MultiPolygon'),coordinates:z.array(polygon).min(1).max(20)}).strict()]);
export type Geometry=z.infer<typeof geometrySchema>;
const sourceLabel=z.string().trim().min(3).max(250).refine(v=>!/[<>\r\n]/.test(v));
export const mapImportSchema=z.object({
 action:z.literal('map'),location:locationSchema,kind:z.enum(['traced_plot','village_boundary']),mappedOn:date,sourceLabel,
 attribution:z.string().trim().min(3).max(400).refine(v=>!/[<>\r\n]/.test(v)),rightsConfirmed:z.literal(true),publicMap:z.boolean().default(false),
 geojson:z.object({type:z.literal('FeatureCollection'),features:z.array(z.object({type:z.literal('Feature'),properties:z.object({dag:z.union([z.string(),z.number().int()]).transform(String).pipe(id).optional()}).passthrough().nullable(),geometry:geometrySchema}).passthrough()).min(1).max(50)}).passthrough()
}).strict().superRefine((v,c)=>{
 if(v.kind==='village_boundary'&&v.geojson.features.length!==1)c.addIssue({code:z.ZodIssueCode.custom,message:'Import one validated village boundary at a time'});
 if(v.kind==='traced_plot'){
 const ids=v.geojson.features.map(f=>f.properties?.dag);
 if(ids.some(x=>!x)||new Set(ids).size!==ids.length)c.addIssue({code:z.ZodIssueCode.custom,message:'Each traced plot needs a unique dag property'});
 }
});
export const revokeSchema=z.object({action:z.literal('revoke'),recordId:z.number().int().positive()}).strict();
export const removeSchema=z.object({action:z.literal('delete_record'),recordId:z.number().int().positive(),confirm:z.literal(true)}).strict();
export const revokeMapSchema=z.object({action:z.literal('revoke_map'),mapId:z.number().int().positive()}).strict();
export type RecordImport=z.infer<typeof recordImportSchema>;
export type MapImport=z.infer<typeof mapImportSchema>;
export type MapLayer={kind:'traced_plot'|'village_boundary';dag:string;geometry:Geometry;sourceLabel:string;attribution:string;mappedOn:string};
