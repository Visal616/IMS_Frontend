// Fake data for testing before connecting to API
import React from "react";
import { p } from "framer-motion/client";
import Logo from "../assets/Logo.jpg";

export const users = [
  {
    id: 1,
    name: "Admin User",
    email: "admin@example.com",
    password: "123456",
    role: "ADMIN",
    pic: Logo,
  },
  {
    id: 2,
    name: "Normal User",
    email: "user@example.com",
    password: "123456",
    role: "USER",
    pic: Logo,
  },
];

export const products = [
  { id: 1, name: "Cement 50kg", category: "Construction", quantity: 25, price: 5.5, image: "src/assets/Logo.jpg" },
  { id: 2, name: "Steel Bar 10mm", category: "Construction", quantity: 12, price: 8.75, image: "src/assets/Logo.jpg" },
  { id: 3, name: "Paint 5L", category: "Decoration", quantity: 4, price: 15.0, image: "src/assets/Logo.jpg" },
  { id: 4, name: "Sand 1 Ton", category: "Construction", quantity: 30, price: 20.0, image: "src/assets/Logo.jpg" },
  { id: 5, name: "Bricks Pack 100", category: "Construction", quantity: 50, price: 45.0, image: "src/assets/Logo.jpg" },
  { id: 6, name: "Wood Planks 2m", category: "Construction", quantity: 18, price: 12.5, image: "src/assets/Logo.jpg" },
  { id: 7, name: "PVC Pipe 2 inch", category: "Plumbing", quantity: 40, price: 3.2, image: "src/assets/Logo.jpg" },
  { id: 8, name: "Copper Wire 10m", category: "Electrical", quantity: 25, price: 7.8, image: "src/assets/Logo.jpg" },
  { id: 9, name: "Light Bulb 60W", category: "Electrical", quantity: 60, price: 2.5, image: "src/assets/Logo.jpg" },
  { id: 10, name: "Door Handle Set", category: "Decoration", quantity: 15, price: 10.0, image: "src/assets/Logo.jpg" },
  { id: 11, name: "Window Glass 1x1m", category: "Decoration", quantity: 8, price: 25.0, image: "src/assets/Logo.jpg" },
  { id: 12, name: "Roof Tile 1m²", category: "Construction", quantity: 20, price: 18.0, image: "src/assets/Logo.jpg" },
  { id: 13, name: "Nails 1kg", category: "Construction", quantity: 100, price: 5.0, image: "src/assets/Logo.jpg" },
  { id: 14, name: "Screws 1kg", category: "Construction", quantity: 90, price: 6.0, image: "src/assets/Logo.jpg" },
  { id: 15, name: "Tile Adhesive 5kg", category: "Construction", quantity: 12, price: 7.5, image: "src/assets/Logo.jpg" },
  { id: 16, name: "Wall Primer 5L", category: "Decoration", quantity: 6, price: 12.0, image: "src/assets/Logo.jpg" },
  { id: 17, name: "Electrical Switch", category: "Electrical", quantity: 35, price: 1.5, image: "src/assets/Logo.jpg" },
  { id: 18, name: "Extension Cord 5m", category: "Electrical", quantity: 22, price: 8.0, image: "src/assets/Logo.jpg" },
  { id: 19, name: "Paint Brush Set", category: "Decoration", quantity: 40, price: 6.0, image: "src/assets/Logo.jpg" },
  { id: 20, name: "Measuring Tape 5m", category: "Tools", quantity: 28, price: 4.0, image: "src/assets/Logo.jpg" },
  { id: 21, name: "Hammer", category: "Tools", quantity: 15, price: 9.5, image: "src/assets/Logo.jpg" },
  { id: 22, name: "Spirit Level 1m", category: "Tools", quantity: 10, price: 14.0, image: "src/assets/Logo.jpg" },
  { id: 23, name: "Safety Helmet", category: "Safety", quantity: 20, price: 11.0, image: "src/assets/Logo.jpg" }
];
