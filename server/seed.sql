insert into restaurants (id, name, category, price, rating, review_count, hours, latitude, longitude, neighborhood, description)
values
  ('burger-district', 'Burger District', 'burger', '$$', 4.6, 128, '11:30 - 00:00', 35.7041, -0.6466, 'Miramar', 'Fast smash burgers, crisp fries, and late-night service near the center.'),
  ('san-marco-pizza', 'Napoli Express', 'pizza', '$$', 3.9, 89, '11:30 - 00:00', 35.6996, -0.6312, 'City Center', 'Thin crust pizza, short menu, and quick takeaway for busy evenings.'),
  ('green-bowl-akid', 'Green Bowl Akid', 'healthy', '$$$', 4.8, 64, '08:00 - 22:00', 35.7089, -0.5908, 'Akid Lotfi', 'Fresh bowls, grilled proteins, juices, and lighter lunch options.'),
  ('port-view-coffee', 'Port View Coffee', 'coffee', '$', 4.2, 142, '07:00 - 23:00', 35.7066, -0.6428, 'Front de Mer', 'Calm espresso bar with simple pastries and a compact seaside menu.'),
  ('dar-el-bahia', 'Dar El Bahia', 'traditional', '$$$', 4.9, 211, '12:00 - 23:30', 35.6939, -0.6254, 'Sidi El Houari', 'Orani classics, slow-cooked dishes, and a small family-style menu.'),
  ('la-sirene', 'La Sirene', 'seafood', '$$$', 4.6, 97, '12:00 - 23:00', 35.7047, -0.6125, 'Hai El Yasmine', 'Charcoal-grilled fish, shrimp skewers, and simple market sides.')
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  price = excluded.price,
  rating = excluded.rating,
  review_count = excluded.review_count,
  hours = excluded.hours,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  neighborhood = excluded.neighborhood,
  description = excluded.description;

delete from restaurant_photos where restaurant_id in (
  'burger-district', 'san-marco-pizza', 'green-bowl-akid', 'port-view-coffee', 'dar-el-bahia', 'la-sirene'
);

insert into restaurant_photos (restaurant_id, url, sort_order)
values
  ('burger-district', 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80', 0),
  ('burger-district', 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=900&q=80', 1),
  ('san-marco-pizza', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 0),
  ('san-marco-pizza', 'https://images.unsplash.com/photo-1594007654729-407eedc4be65?auto=format&fit=crop&w=900&q=80', 1),
  ('green-bowl-akid', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80', 0),
  ('green-bowl-akid', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80', 1),
  ('port-view-coffee', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80', 0),
  ('port-view-coffee', 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80', 1),
  ('dar-el-bahia', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80', 0),
  ('dar-el-bahia', 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=900&q=80', 1),
  ('la-sirene', 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=900&q=80', 0),
  ('la-sirene', 'https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?auto=format&fit=crop&w=900&q=80', 1);

delete from menu_items where restaurant_id in (
  'burger-district', 'san-marco-pizza', 'green-bowl-akid', 'port-view-coffee', 'dar-el-bahia', 'la-sirene'
);

insert into menu_items (restaurant_id, name, price, sort_order)
values
  ('burger-district', 'Classic smash burger', '850 DA', 0),
  ('burger-district', 'Harissa chicken burger', '780 DA', 1),
  ('burger-district', 'Loaded fries', '420 DA', 2),
  ('san-marco-pizza', 'Margherita', '700 DA', 0),
  ('san-marco-pizza', 'Tuna and olives', '920 DA', 1),
  ('san-marco-pizza', 'Spicy merguez', '980 DA', 2),
  ('green-bowl-akid', 'Chicken quinoa bowl', '1,050 DA', 0),
  ('green-bowl-akid', 'Mediterranean salad', '850 DA', 1),
  ('green-bowl-akid', 'Date and almond smoothie', '520 DA', 2),
  ('port-view-coffee', 'Espresso', '180 DA', 0),
  ('port-view-coffee', 'Cappuccino', '320 DA', 1),
  ('port-view-coffee', 'Almond croissant', '360 DA', 2),
  ('dar-el-bahia', 'Rechta with chicken', '1,150 DA', 0),
  ('dar-el-bahia', 'Chorba frik', '430 DA', 1),
  ('dar-el-bahia', 'Lham lahlou', '1,250 DA', 2),
  ('la-sirene', 'Grilled dorade', '1,650 DA', 0),
  ('la-sirene', 'Shrimp skewers', '1,300 DA', 1),
  ('la-sirene', 'Chakchouka side', '380 DA', 2);