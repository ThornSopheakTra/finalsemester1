// Static product data for CRAVE & CO.
// PRODUCT pictures only — each `image` points to a local file inside assets/.
// These files are NOT reused for category images (see data/categories.js).
// Spaces in file names are URL-encoded (%20). Swap any `image` path to change the picture.
// Prices are in US dollars (USD) and stored as plain numbers (e.g. 3.59).

export const products = [
    {
        id: 1,
        name: "Crave Classic Burger",
        category: "Burgers",
        description: "Juicy beef patty with lettuce, tomato, pickles and signature sauce.",
        price: 3.59,
        image: "assets/burger/delicious-burger-no-background-png.webp",
        isBestSeller: true
    },
    {
        id: 2,
        name: "Crispy Chicken Burger",
        category: "Burgers",
        description: "Crispy chicken fillet with fresh lettuce and signature sauce.",
        price: 3.29,
        image: "assets/burger/burger-delicious-no-background-png.webp",
        isBestSeller: true
    },
    {
        id: 3,
        name: "Cheese Burger",
        category: "Burgers",
        description: "Beef patty with melted cheese, lettuce and tomato.",
        price: 3.59,
        image: "assets/burger/cheese%20burger.webp",
        isBestSeller: false
    },
    {
        id: 4,
        name: "BBQ Bacon Burger",
        category: "Burgers",
        description: "Beef patty with smoked bacon, cheese and barbecue sauce.",
        price: 3.59,
        image: "assets/burger/bacon%20burger.png",
        isBestSeller: true
    },
    {
        id: 5,
        name: "Spicy Chicken Fillet",
        category: "Chicken",
        description: "Crispy chicken fillet with spicy coating and signature sauce.",
        price: 2.98,
        image: "assets/chicken/single%20chicken.png",
        isBestSeller: true
    },
    {
        id: 6,
        name: "Grilled Chicken Sandwich",
        category: "Chicken",
        description: "Grilled chicken breast with lettuce, tomato and light sauce.",
        price: 2.98,
        image: "assets/chicken/honey%20chicken.webp",
        isBestSeller: false
    },
    {
        id: 7,
        name: "Chicken Nuggets",
        category: "Chicken",
        description: "Crispy chicken nuggets served with your choice of dip.",
        price: 2.26,
        image: "assets/chicken/korea%20chicken.webp",
        isBestSeller: true
    },
    {
        id: 8,
        name: "Chicken Wrap",
        category: "Wraps",
        description: "Grilled chicken, lettuce, tomato and sauce in a soft tortilla.",
        price: 2.86,
        image: "assets/wrap/chicken.png",
        isBestSeller: false
    },
    {
        id: 9,
        name: "Veggie Wrap",
        category: "Wraps",
        description: "Fresh vegetables and lettuce in a soft tortilla with light sauce.",
        price: 2.26,
        image: "assets/wrap/cambo%20set.webp",
        isBestSeller: false
    },
    {
        id: 10,
        name: "Crispy Fries",
        category: "Fries",
        description: "Golden potato fries seasoned lightly with salt.",
        price: 1.96,
        image: "assets/fries/normal%20frie.webp",
        isBestSeller: true
    },
    {
        id: 11,
        name: "Loaded Fries",
        category: "Fries",
        description: "Fries topped with cheese, sour cream and fresh green onion.",
        price: 2.56,
        image: "assets/fries/salt%20fries.png",
        isBestSeller: false
    },
    {
        id: 12,
        name: "Soft Drink",
        category: "Drinks",
        description: "Chilled soft drink, served in a cup.",
        price: 0.9,
        image: "assets/drink/coke.png",
        isBestSeller: false
    },
    {
        id: 13,
        name: "Milkshake",
        category: "Drinks",
        description: "Thick milkshake in chocolate, vanilla or strawberry flavour.",
        price: 1.96,
        image: "assets/drink/sprite.webp",
        isBestSeller: true
    },
    {
        id: 14,
        name: "Chocolate Sundae",
        category: "Desserts",
        description: "Vanilla ice cream with chocolate sauce and whipped cream.",
        price: 1.96,
        image: "assets/dessert/chocolate%20cake.webp",
        isBestSeller: false
    },
    {
        id: 15,
        name: "Cheesecake",
        category: "Desserts",
        description: "Smooth cheesecake slice with berry coulis.",
        price: 1.96,
        image: "assets/dessert/strawberry%20pudding.webp",
        isBestSeller: false
    }
];
