declare module '@agentic/scraper' {
  export function searchAllSites(query: string): Promise<Array<{
    site: string;
    productId?: string;
    title: string;
    price?: number;
    rating?: number;
    reviews?: number;
    availability?: string;
    image?: string;
    url?: string;
  }>>;
}

