import { assertSupabase } from "./supabaseClient.js";

function toRestaurant(row) {
  const photos = [...(row.restaurant_photos || [])]
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    .map((photo) => photo.url);

  const menu = [...(row.menu_items || [])]
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    .map((item) => ({ name: item.name, price: item.price }));

  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    rating: Number(row.rating || 0),
    reviewCount: Number(row.review_count || 0),
    hours: row.hours,
    position: [Number(row.latitude), Number(row.longitude)],
    neighborhood: row.neighborhood,
    description: row.description,
    photos,
    menu,
  };
}

export async function getRestaurantsFromSupabase() {
  const client = assertSupabase();
  const { data, error } = await client
    .from("restaurants")
    .select(`
      id,
      name,
      category,
      price,
      rating,
      review_count,
      hours,
      latitude,
      longitude,
      neighborhood,
      description,
      restaurant_photos(url, sort_order),
      menu_items(name, price, sort_order)
    `)
    .order("name", { ascending: true });

  if (error) throw error;
  return (data || []).map(toRestaurant);
}

export async function getRestaurantFromSupabase(id) {
  const client = assertSupabase();
  const { data, error } = await client
    .from("restaurants")
    .select(`
      id,
      name,
      category,
      price,
      rating,
      review_count,
      hours,
      latitude,
      longitude,
      neighborhood,
      description,
      restaurant_photos(url, sort_order),
      menu_items(name, price, sort_order)
    `)
    .eq("id", id)
    .single();

  if (error) throw error;
  return toRestaurant(data);
}

async function ensureUser(userId) {
  const client = assertSupabase();
  const safeUserId = userId || "guest";
  const email = safeUserId.includes("@") ? safeUserId : `${safeUserId}@manger.local`;

  const { error } = await client
    .from("app_users")
    .upsert({ id: safeUserId, email, name: safeUserId }, { onConflict: "id" });

  if (error) throw error;
  return safeUserId;
}

export async function getFavoritesFromSupabase(userId) {
  const client = assertSupabase();
  const safeUserId = await ensureUser(userId);
  const { data, error } = await client
    .from("favorites")
    .select("restaurant_id")
    .eq("user_id", safeUserId);

  if (error) throw error;
  return new Set((data || []).map((favorite) => favorite.restaurant_id));
}

export async function addFavoriteToSupabase(userId, restaurantId) {
  const client = assertSupabase();
  const safeUserId = await ensureUser(userId);
  const { error } = await client
    .from("favorites")
    .upsert({ user_id: safeUserId, restaurant_id: restaurantId }, { onConflict: "user_id,restaurant_id" });

  if (error) throw error;
  return getFavoritesFromSupabase(safeUserId);
}

export async function removeFavoriteFromSupabase(userId, restaurantId) {
  const client = assertSupabase();
  const safeUserId = await ensureUser(userId);
  const { error } = await client
    .from("favorites")
    .delete()
    .eq("user_id", safeUserId)
    .eq("restaurant_id", restaurantId);

  if (error) throw error;
  return getFavoritesFromSupabase(safeUserId);
}

export async function saveRatingToSupabase(userId, restaurantId, rating) {
  const client = assertSupabase();
  const safeUserId = await ensureUser(userId);
  const { error } = await client
    .from("ratings")
    .upsert(
      { user_id: safeUserId, restaurant_id: restaurantId, rating },
      { onConflict: "user_id,restaurant_id" }
    );

  if (error) throw error;

  const { data, error: ratingsError } = await client
    .from("ratings")
    .select("rating")
    .eq("restaurant_id", restaurantId);

  if (ratingsError) throw ratingsError;

  const values = (data || []).map((item) => Number(item.rating));
  const average = values.length ? values.reduce((sum, item) => sum + item, 0) / values.length : rating;

  await client
    .from("restaurants")
    .update({ rating: Number(average.toFixed(1)), review_count: values.length })
    .eq("id", restaurantId);

  return { average: Number(average.toFixed(1)), count: values.length };
}