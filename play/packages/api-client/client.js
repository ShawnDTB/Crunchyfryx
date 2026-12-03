export class ApiError extends Error {
  constructor(status,code) { super(code); this.status=status; }
}
export function apiClient(origin='',panel=false,getToken=()=>null) {
  return async (path,data) => {
    const headers=new Headers();
    const token=getToken();
    if (token) headers.set('Authorization','Bearer '+token);
    if (data!==undefined) headers.set('Content-Type','application/json');
    const response=await fetch(origin+'/api/v1'+path,{method:data===undefined?'GET':'POST',
      credentials:panel?'omit':'same-origin',headers,body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(10000)});
    if (response.status===204) return null;
    const parsed=await response.json().catch(()=>({error:'service_unavailable'}));
    if (!response.ok || parsed.error) throw new ApiError(response.status,parsed.error || 'service_unavailable');
    return parsed;
  };
}
