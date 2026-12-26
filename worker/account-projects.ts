import { SUMMARY_CONTEXT,summarize } from './catalog.ts';
import { getSessionAccount } from './auth.ts';
import { json,jsonBody,requireOrigin } from './http.ts';
import type { Env } from './env.ts';

const VISIBLE="t.approved=1 AND t.status!='archived'";

export async function accountProjects(request:Request,env:Env,slug?:string):Promise<Response> {
  const account=await getSessionAccount(request,env);if(!account)return json({error:'sign-in-required'},401);
  if(slug&&request.method==='GET') {
    const row=await env.DB.prepare(`SELECT p.bookmarked,p.following FROM managed_tools t
      LEFT JOIN account_projects p ON p.slug=t.slug AND p.account_id=?
      WHERE t.slug=? AND ${VISIBLE}`)
      .bind(account.id,slug).first<{bookmarked:number|null;following:number|null}>();
    if(!row)return json({error:'product-not-found'},404);
    return json({bookmarked:row.bookmarked===1,following:row.following===1});
  }
  if(!slug&&request.method==='GET') {
    const rows=await env.DB.prepare(`SELECT p.slug,p.bookmarked,p.following,json_remove(t.content_json,'$.description','$.sources','$.wish.blessingLong') AS content_json,t.star_count,length(json_extract(t.content_json,'$.description')) AS description_length,${SUMMARY_CONTEXT} AS summary_context,t.trusted_star_count,t.published_at,t.updated_at
      FROM account_projects p JOIN managed_tools t ON t.slug=p.slug WHERE p.account_id=? AND (p.bookmarked=1 OR p.following=1)
      AND ${VISIBLE} ORDER BY p.updated_at DESC LIMIT 100`).bind(account.id).all<{slug:string;bookmarked:number;following:number;content_json:string;star_count:number;description_length:number;summary_context:string;trusted_star_count:number;published_at:string;updated_at:string}>();
    return json({projects:(rows.results ?? []).map(row=>({tool:summarize({...JSON.parse(row.content_json),publishedAt:row.published_at,updatedAt:row.updated_at},row.star_count,row.description_length,row.trusted_star_count,row.summary_context),bookmarked:row.bookmarked===1,following:row.following===1}))});
  }
  if(!slug||request.method!=='PUT')return json({error:'method-not-allowed'},405);requireOrigin(request);
  const {bookmarked,following}=await jsonBody(request);
  if((bookmarked===undefined&&following===undefined)||(bookmarked!==undefined&&typeof bookmarked!=='boolean')||
    (following!==undefined&&typeof following!=='boolean'))return json({error:'invalid-input'},400);
  const save=bookmarked===undefined?null:Number(bookmarked),follow=following===undefined?null:Number(following);
  const now=new Date().toISOString();
  // A bookmark action from another tab must never restore a stale follow.
  // Check visibility and update only the supplied flags in the same statement.
  const row=await env.DB.prepare(`INSERT INTO account_projects(account_id,slug,bookmarked,following,created_at,updated_at)
    SELECT ?,t.slug,COALESCE(?,0),COALESCE(?,0),?,? FROM managed_tools t WHERE t.slug=? AND ${VISIBLE}
    ON CONFLICT(account_id,slug) DO UPDATE SET bookmarked=COALESCE(?,account_projects.bookmarked),
      following=COALESCE(?,account_projects.following),updated_at=excluded.updated_at
    RETURNING bookmarked,following`)
    .bind(account.id,save,follow,now,now,slug,save,follow).first<{bookmarked:number;following:number}>();
  if(!row)return json({error:'product-not-found'},404);
  return json({ok:true,bookmarked:row.bookmarked===1,following:row.following===1});
}
