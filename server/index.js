import { createServer } from "node:http";
import { URL } from "node:url";
import { restaurants } from "./data.js";
import { isSupabaseEnabled, SUPABASE_URL } from "./supabaseClient.js";
import {
  addFavoriteToSupabase,
  getFavoritesFromSupabase,
  getRestaurantFromSupabase,
  getRestaurantsFromSupabase,
  removeFavoriteFromSupabase,
  saveRatingToSupabase,
} from "./supabaseRepository.js";

const PORT = Number(process.env.PORT || 4000);
const ORAN_CENTER = [35.6977, -0.6337];

const favoritesByUser = new Map();
const ratingsByRestaurant = new Map();

function toRad(value) {
  return (value * Math.PI) / 180;
}

function getDistanceKm(a, b) {
  const earthRadiusKm = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function filterRestaurants(url, sourceRestaurants = restaurants) {
  const lat = Number(url.searchParams.get("lat") || ORAN_CENTER[0]);
  const lng = Number(url.searchParams.get("lng") || ORAN_CENTER[1]);
  const radius = Number(url.searchParams.get("radius") || 3);
  const category = url.searchParams.get("category") || "All";
  const price = url.searchParams.get("price") || "All";
  const minRating = Number(url.searchParams.get("rating") || 0);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const origin = [lat, lng];

  return sourceRestaurants
    .map((restaurant) => ({
      ...restaurant,
      distanceKm: Number(getDistanceKm(origin, restaurant.position).toFixed(2)),
    }))
    .filter((restaurant) => restaurant.distanceKm <= radius)
    .filter((restaurant) => category === "All" || restaurant.category === category)
    .filter((restaurant) => price === "All" || restaurant.price === price)
    .filter((restaurant) => restaurant.rating >= minRating)
    .filter((restaurant) => {
      if (!q) return true;
      return [restaurant.name, restaurant.category, restaurant.neighborhood, restaurant.description]
        .some((field) => field.toLowerCase().includes(q));
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

function getFavorites(userId) {
  return favoritesByUser.get(userId) || new Set();
}

async function handleRequest(req, res) {
  const url = new URL(req.url || "/", `http://${req.headers.host}`);
  const path = url.pathname;

  if (req.method === "OPTIONS") return sendJson(res, 200, { ok: true });
  if ((req.method === "GET" || req.method === "HEAD") && path === "/health") {
    return sendJson(res, 200, {
      ok: true,
      backend: isSupabaseEnabled ? "supabase" : "memory",
      supabaseUrl: SUPABASE_URL,
    });
  }

  if (req.method === "GET" && path === "/restaurants") {
    const sourceRestaurants = isSupabaseEnabled ? await getRestaurantsFromSupabase() : restaurants;
    return sendJson(res, 200, {
      source: isSupabaseEnabled ? "supabase" : "memory",
      restaurants: filterRestaurants(url, sourceRestaurants),
    });
  }

  if (req.method === "GET" && path.startsWith("/restaurants/")) {
    const id = decodeURIComponent(path.split("/")[2] || "");
    const restaurant = isSupabaseEnabled
      ? await getRestaurantFromSupabase(id)
      : restaurants.find((item) => item.id === id);
    if (!restaurant) return sendJson(res, 404, { error: "Restaurant not found" });
    return sendJson(res, 200, { source: isSupabaseEnabled ? "supabase" : "memory", restaurant });
  }

  if (req.method === "GET" && path.startsWith("/favorites/")) {
    const userId = decodeURIComponent(path.split("/")[2] || "guest");
    const favoriteIds = isSupabaseEnabled ? await getFavoritesFromSupabase(userId) : getFavorites(userId);
    const sourceRestaurants = isSupabaseEnabled ? await getRestaurantsFromSupabase() : restaurants;
    const favorites = sourceRestaurants.filter((restaurant) => favoriteIds.has(restaurant.id));
    return sendJson(res, 200, { source: isSupabaseEnabled ? "supabase" : "memory", favorites });
  }

  if (req.method === "POST" && path === "/favorites") {
    const body = await readBody(req);
    const userId = body.userId || "guest";
    const restaurantId = body.restaurantId;
    if (!restaurantId) return sendJson(res, 400, { error: "restaurantId is required" });
    if (isSupabaseEnabled) {
      const favorites = await addFavoriteToSupabase(userId, restaurantId);
      return sendJson(res, 201, { ok: true, source: "supabase", favorites: [...favorites] });
    }
    const userFavorites = getFavorites(userId);
    userFavorites.add(restaurantId);
    favoritesByUser.set(userId, userFavorites);
    return sendJson(res, 201, { ok: true, favorites: [...userFavorites] });
  }

  if (req.method === "DELETE" && path.startsWith("/favorites/")) {
    const [, , userId = "guest", restaurantId] = path.split("/").map(decodeURIComponent);
    if (isSupabaseEnabled) {
      const favorites = await removeFavoriteFromSupabase(userId, restaurantId);
      return sendJson(res, 200, { ok: true, source: "supabase", favorites: [...favorites] });
    }
    const userFavorites = getFavorites(userId);
    userFavorites.delete(restaurantId);
    favoritesByUser.set(userId, userFavorites);
    return sendJson(res, 200, { ok: true, favorites: [...userFavorites] });
  }

  if (req.method === "POST" && path === "/ratings") {
    const body = await readBody(req);
    const userId = body.userId || "guest";
    const restaurantId = body.restaurantId;
    const rating = Number(body.rating);
    if (!restaurantId || !Number.isFinite(rating)) {
      return sendJson(res, 400, { error: "restaurantId and rating are required" });
    }
    if (isSupabaseEnabled) {
      const result = await saveRatingToSupabase(userId, restaurantId, rating);
      return sendJson(res, 201, { ok: true, source: "supabase", ...result });
    }
    const restaurantRatings = ratingsByRestaurant.get(restaurantId) || new Map();
    restaurantRatings.set(userId, rating);
    ratingsByRestaurant.set(restaurantId, restaurantRatings);
    const values = [...restaurantRatings.values()];
    const average = values.reduce((sum, item) => sum + item, 0) / values.length;
    return sendJson(res, 201, { ok: true, average: Number(average.toFixed(1)), count: values.length });
  }

  return sendJson(res, 404, { error: "Route not found" });
}

createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    sendJson(res, 500, { error: error.message || "Server error" });
  });
}).listen(PORT, () => {
  console.log(`Manger.dz API running on http://localhost:${PORT}`);
  console.log(`Data source: ${isSupabaseEnabled ? `Supabase (${SUPABASE_URL})` : "in-memory fallback"}`);
});