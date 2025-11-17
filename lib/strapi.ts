// src/lib/strapi.ts

import qs from "qs";
import { Post, StrapiResponse, HomePage, StrapiMedia } from "./types";

// URL de Strapi (elimina barras finales automáticamente)
function getStrapiURL(): string {
  const url = process.env.NEXT_PUBLIC_STRAPI_API_URL || "http://127.0.0.1:1337";
  // Elimina la barra final si existe
  return url.replace(/\/$/, '');
}

// Token de Strapi
function getStrapiToken(): string {
  const token = process.env.STRAPI_API_TOKEN;
  if (!token) {
    throw new Error("Error: STRAPI_API_TOKEN no está definido en .env.local");
  }
  return token;
}

// Peticiones a la API con Fetch
async function fetchStrapiAPI<T>(endpoint: string, query: object = {}, options: RequestInit = {}): Promise<T> {
  const apiUrl = getStrapiURL();
  const apiToken = getStrapiToken();

  const queryString = qs.stringify(query, {
    encodeValuesOnly: true,
  });

  // Asegura que el endpoint comience con /
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const fetchUrl = `${apiUrl}${cleanEndpoint}${queryString ? `?${queryString}` : ''}`;
  
  console.log(`Querying Strapi: ${fetchUrl}`); // Log

  const res = await fetch(fetchUrl, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiToken}`,
    },
    ...options,
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Error en la respuesta de Strapi:", errorBody);
    throw new Error(`Fallo al obtener datos de Strapi: ${res.statusText}`);
  }

  const data = await res.json();
  return data as T;
}

// Interfaz para Single Types de Strapi
interface StrapiSingleResponse<T> {
  data: T;
  meta: object;
}

export async function getHomePageData(): Promise<HomePage> {
  const query = {
    populate: {
      hero_imagen: true, 
    },
  };

  const response = await fetchStrapiAPI<StrapiSingleResponse<HomePage>>(
    "/api/pagina-de-inicio",
    query,
    { cache: "no-store" }
  );

  return response.data;
}

export async function getStrapiPosts(): Promise<Post[]> {
  const query = {
    populate: "*",
    sort: { publishedAt: 'desc' },
  };
  
  const response = await fetchStrapiAPI<StrapiResponse<Post>>(
    "/api/posts", 
    query, 
    { cache: "no-store" }
  );
  
  return response.data;
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const query = {
    filters: {
      slug: {
        $eq: slug,
      },
    },
    populate: "*",
  };

  const response = await fetchStrapiAPI<StrapiResponse<Post>>(
    "/api/posts", 
    query, 
    { cache: "no-store" }
  );

  if (response.data.length === 0) {
    return null;
  }

  return response.data[0];
}
