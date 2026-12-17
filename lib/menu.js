// Sample data. Every restaurant here is fictional (Ahmedabad-ish). Prices in rupees, eta in minutes.
// Dish row: [name, price, diet (v = veg, e = egg, n = non-veg), spice 0-3, tags]
const R = [
  { name: "Green Bowl Co.", cuisines: ["healthy", "continental"], rating: 4.5, eta: 18, dishes: [
    ["Quinoa Salad Bowl", 229, "v", 0, "light healthy protein salad"],
    ["Paneer Tikka Salad", 249, "v", 1, "light healthy protein salad"],
    ["Hummus Veg Wrap", 199, "v", 1, "light healthy wrap"],
    ["Greek Yogurt Parfait", 179, "v", 0, "light healthy sweet breakfast"],
    ["Watermelon Cooler", 129, "v", 0, "light drink cold"],
    ["Avocado Toast", 269, "v", 0, "light healthy breakfast"],
  ] },
  { name: "Nawabi Handi", cuisines: ["mughlai", "north-indian"], rating: 4.3, eta: 35, dishes: [
    ["Chicken Dum Biryani", 329, "n", 2, "heavy biryani rice meal comfort"],
    ["Mutton Biryani", 429, "n", 2, "heavy biryani rice meal"],
    ["Veg Dum Biryani", 259, "v", 2, "heavy biryani rice meal"],
    ["Egg Biryani", 279, "e", 2, "heavy biryani rice meal"],
    ["Chicken Seekh Kebab", 289, "n", 2, "protein snack"],
    ["Phirni", 119, "v", 0, "dessert sweet cold"],
  ] },
  { name: "Udupi Express", cuisines: ["south-indian"], rating: 4.4, eta: 15, dishes: [
    ["Idli Sambar", 89, "v", 1, "light breakfast comfort"],
    ["Masala Dosa", 129, "v", 1, "dosa breakfast meal"],
    ["Rava Dosa", 139, "v", 1, "dosa breakfast"],
    ["Curd Rice", 109, "v", 0, "light rice comfort cold"],
    ["Medu Vada", 99, "v", 1, "snack breakfast"],
    ["Filter Coffee", 49, "v", 0, "drink"],
  ] },
  { name: "Thali House", cuisines: ["gujarati"], rating: 4.6, eta: 25, dishes: [
    ["Gujarati Thali", 299, "v", 1, "thali meal heavy comfort"],
    ["Jain Mini Thali", 219, "v", 0, "thali meal jain"],
    ["Khichdi Kadhi", 179, "v", 0, "light comfort meal rice"],
    ["Khaman Dhokla", 99, "v", 0, "light snack jain breakfast"],
    ["Handvo", 129, "v", 1, "snack"],
    ["Chaas", 49, "v", 0, "drink cold light jain"],
  ] },
  { name: "Slice Theory", cuisines: ["italian"], rating: 4.2, eta: 30, dishes: [
    ["Margherita Pizza", 249, "v", 0, "pizza heavy"],
    ["Farmhouse Pizza", 349, "v", 0, "pizza heavy"],
    ["Chicken Pepperoni Pizza", 429, "n", 1, "pizza heavy"],
    ["Garlic Bread", 149, "v", 0, "snack bread"],
    ["Pesto Pasta", 289, "v", 0, "pasta meal"],
    ["Penne Arrabbiata", 279, "v", 2, "pasta meal"],
  ] },
  { name: "Red Lantern Wok", cuisines: ["chinese"], rating: 4.0, eta: 28, dishes: [
    ["Veg Hakka Noodles", 199, "v", 2, "noodles meal"],
    ["Chicken Fried Rice", 239, "n", 1, "rice meal"],
    ["Chilli Paneer Dry", 249, "v", 3, "snack"],
    ["Hot and Sour Soup", 139, "v", 3, "soup light"],
    ["Chicken Manchow Soup", 159, "n", 2, "soup light"],
    ["Steamed Veg Momos", 149, "v", 1, "snack light"],
  ] },
  { name: "Burger Junction", cuisines: ["american", "fast-food"], rating: 3.9, eta: 20, dishes: [
    ["Classic Veg Burger", 129, "v", 1, "burger heavy"],
    ["Crispy Chicken Burger", 189, "n", 1, "burger heavy"],
    ["Peri Peri Fries", 119, "v", 2, "snack"],
    ["Grilled Chicken Burger", 219, "n", 1, "burger protein"],
    ["Chocolate Shake", 159, "v", 0, "drink sweet cold"],
  ] },
  { name: "Punjab Da Dhaba", cuisines: ["north-indian", "punjabi"], rating: 4.3, eta: 40, dishes: [
    ["Butter Chicken with 2 Butter Naan", 379, "n", 1, "heavy comfort meal"],
    ["Dal Makhani with Jeera Rice", 269, "v", 1, "heavy comfort meal rice"],
    ["Paneer Butter Masala", 289, "v", 1, "heavy meal"],
    ["Chole Bhature", 199, "v", 2, "heavy breakfast meal"],
    ["Tandoori Roti", 30, "v", 0, "bread"],
    ["Sweet Lassi", 89, "v", 0, "drink sweet cold"],
  ] },
  { name: "Chaat Chowk", cuisines: ["street-food"], rating: 4.1, eta: 15, dishes: [
    ["Pani Puri", 69, "v", 2, "snack light"],
    ["Sev Puri", 89, "v", 2, "snack"],
    ["Pav Bhaji", 149, "v", 2, "heavy meal"],
    ["Dabeli", 59, "v", 2, "snack"],
    ["Bhel Puri", 79, "v", 1, "snack light"],
    ["Vada Pav", 49, "v", 2, "snack"],
  ] },
  { name: "Protein Lab", cuisines: ["healthy"], rating: 4.4, eta: 22, dishes: [
    ["Grilled Chicken Rice Bowl", 299, "n", 1, "protein healthy meal rice"],
    ["Egg White Omelette", 179, "e", 0, "protein healthy light breakfast"],
    ["Paneer Protein Bowl", 279, "v", 1, "protein healthy meal"],
    ["Chicken Caesar Salad", 289, "n", 0, "salad protein light healthy"],
    ["Peanut Butter Smoothie", 199, "v", 0, "drink protein cold sweet"],
    ["Tofu Stir Fry", 259, "v", 1, "protein healthy light meal"],
  ] },
  { name: "The Sweet Spot", cuisines: ["desserts"], rating: 4.7, eta: 20, dishes: [
    ["Gulab Jamun (2 pcs)", 79, "v", 0, "dessert sweet"],
    ["Chocolate Brownie", 129, "v", 0, "dessert sweet"],
    ["Kesar Kulfi", 99, "v", 0, "dessert sweet cold"],
    ["Rasmalai", 119, "v", 0, "dessert sweet cold"],
    ["Mango Ice Cream Tub", 199, "v", 0, "dessert sweet cold"],
  ] },
  { name: "Morning Glory Cafe", cuisines: ["cafe"], rating: 4.2, eta: 18, dishes: [
    ["Poha", 79, "v", 1, "breakfast light"],
    ["Upma", 79, "v", 0, "breakfast light"],
    ["Masala Omelette with Toast", 129, "e", 1, "breakfast protein"],
    ["Cold Coffee", 129, "v", 0, "drink cold sweet"],
    ["Veg Club Sandwich", 169, "v", 1, "sandwich"],
    ["Masala Chai", 39, "v", 0, "drink"],
  ] },
  { name: "Coastal Curry Co.", cuisines: ["south-indian", "seafood"], rating: 4.3, eta: 38, dishes: [
    ["Fish Curry Rice", 349, "n", 2, "meal rice"],
    ["Prawn Fry", 399, "n", 3, "snack protein"],
    ["Appam with Veg Stew", 229, "v", 0, "meal light"],
    ["Neer Dosa with Chicken Sukka", 329, "n", 3, "meal dosa"],
  ] },
  { name: "Seoul Bowl", cuisines: ["korean"], rating: 4.1, eta: 32, dishes: [
    ["Kimchi Fried Rice", 269, "v", 2, "rice meal"],
    ["Korean Fried Chicken", 349, "n", 2, "heavy snack"],
    ["Veg Bibimbap", 299, "v", 1, "healthy meal rice"],
    ["Chicken Ramen", 329, "n", 2, "noodles soup meal"],
  ] },
  { name: "Roll Street", cuisines: ["street-food", "rolls"], rating: 4.0, eta: 16, dishes: [
    ["Paneer Kathi Roll", 149, "v", 2, "wrap"],
    ["Chicken Kathi Roll", 179, "n", 2, "wrap protein"],
    ["Egg Roll", 119, "e", 1, "wrap"],
    ["Veg Frankie", 109, "v", 1, "wrap"],
  ] },
  { name: "Cantina 22", cuisines: ["mexican"], rating: 4.0, eta: 34, dishes: [
    ["Veg Burrito Bowl", 279, "v", 1, "healthy meal rice"],
    ["Chicken Tacos (3 pcs)", 299, "n", 2, "meal"],
    ["Nachos with Salsa", 199, "v", 1, "snack"],
  ] },
  { name: "Khichdi Kitchen", cuisines: ["gujarati", "comfort"], rating: 4.5, eta: 24, dishes: [
    ["Moong Dal Khichdi", 149, "v", 0, "light comfort meal rice jain"],
    ["Masala Khichdi", 169, "v", 1, "comfort meal rice"],
    ["Dal Dhokli", 179, "v", 1, "comfort meal"],
  ] },
  { name: "Toast & Co.", cuisines: ["street-food", "cafe"], rating: 4.1, eta: 14, dishes: [
    ["Bombay Masala Toast", 119, "v", 2, "sandwich"],
    ["Veg Grilled Sandwich", 99, "v", 1, "sandwich light"],
    ["Cheese Chilli Toast", 129, "v", 2, "sandwich snack"],
  ] },
  { name: "Deccan Degh", cuisines: ["hyderabadi", "mughlai"], rating: 4.0, eta: 28, dishes: [
    ["Hyderabadi Chicken Biryani", 299, "n", 3, "heavy biryani rice meal"],
    ["Paneer Biryani", 269, "v", 2, "heavy biryani rice meal"],
    ["Mirchi Ka Salan", 129, "v", 3, "meal"],
  ] },
  { name: "Soup Story", cuisines: ["continental", "healthy"], rating: 4.2, eta: 20, dishes: [
    ["Tomato Basil Soup", 129, "v", 0, "soup light"],
    ["Lemon Coriander Soup", 129, "v", 1, "soup light healthy"],
    ["Chicken Clear Soup", 159, "n", 0, "soup light protein healthy"],
    ["Minestrone", 149, "v", 0, "soup light healthy"],
  ] },
];

export const DISHES = R.flatMap((r, ri) => r.dishes.map(([name, price, diet, spice, tags], di) => ({
  id: `${ri}-${di}`, name, price, diet, spice, tags: tags.split(" "),
  restaurant: r.name, cuisines: r.cuisines, rating: r.rating, eta: r.eta,
})));

export const TAGS = [...new Set(DISHES.flatMap(d => d.tags))].sort();
export const CUISINES = [...new Set(DISHES.flatMap(d => d.cuisines))].sort();
