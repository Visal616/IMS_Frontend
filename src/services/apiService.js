import axios from "axios";

const API_URL = "http://localhost:8080/api";

export const getProducts = async () => {
  return axios.get(`${API_URL}/products`);
};

export const deleteProduct = async (id) => {
  return axios.delete(`${API_URL}/products/${id}`);
};
