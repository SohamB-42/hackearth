declare module '@agentic/scraper' {
  export function searchAllSites(query: string): Promise<any[]>;
}
declare module '@agentic/agent' {
  export function createAgent(): { handleMessage(message: string, history: Array<{ role: string; content: string }>): Promise<{ text: string; results?: any[] }> };
}

