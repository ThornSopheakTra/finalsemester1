// store.js — in-memory cache of catalog data.
//
// Catalog lists are loaded from the bundled static JavaScript data.

import { products as staticProducts } from "../data/products.js";
import { categories as staticCategories } from "../data/categories.js";
import { deals as staticDeals } from "../data/deals.js";

let products = [];
let categories = [];
let deals = [];

export async function loadCatalog() {
    products = staticProducts;
    categories = staticCategories;
    deals = staticDeals;
}

export function getProducts() {
    return products;
}

export function getCategories() {
    return categories;
}

export function getDeals() {
    return deals;
}

export function findProduct(id) {
    const numericId = Number(id);
    return products.find((product) => Number(product.id) === numericId);
}
