/** An unavailable HTTP reader is never a successful empty slate. */
export async function readDailyEdgeAuditResponse(response:Response):Promise<unknown>{
 if(!response.ok)throw new Error("Member board reader unavailable");
 return response.json();
}
