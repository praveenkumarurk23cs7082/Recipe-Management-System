import React, { useState, useEffect } from "react";
import axios from "axios";

function RecipeList({ setIsLoggedIn }) {
    const [recipes, setRecipes] = useState([]);
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("title");
    const [filter, setFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [editingRecipe, setEditingRecipe] = useState(null);
    const [updatedRecipe, setUpdatedRecipe] = useState({ title: "", ingredients: "", instructions: "" });

    const [newRecipe, setNewRecipe] = useState({ title: "", ingredients: "", instructions: "" });

    // Fetch recipes
    const fetchRecipes = async () => {
        try {
            const response = await axios.get(`http://localhost:5000/recipes?page=${currentPage}&sortBy=${sortBy}&filter=${filter}&search=${search}`);
            setRecipes(response.data.recipes);
            setTotalPages(response.data.totalPages);
        } catch (error) {
            console.error("Error fetching recipes:", error);
        }
    };

    useEffect(() => {
        fetchRecipes();
    }, [currentPage, sortBy, filter]);

    // Add Recipe
    const handleAddRecipe = async () => {
        await axios.post("http://localhost:5000/recipes", newRecipe);
        setNewRecipe({ title: "", ingredients: "", instructions: "" });
        fetchRecipes();
    };

    // Update Recipe
    const handleUpdate = async (id) => {
        await axios.put(`http://localhost:5000/recipes/${id}`, updatedRecipe);
        setEditingRecipe(null);
        fetchRecipes();
    };

    // Delete Recipe
    const handleDelete = async (id) => {
        await axios.delete(`http://localhost:5000/recipes/${id}`);
        fetchRecipes();
    };

    return (
        <div>
            <button onClick={() => { localStorage.removeItem("token"); setIsLoggedIn(false); }}>Logout</button>

            <h2>Add Recipe</h2>
            <input type="text" placeholder="Title" value={newRecipe.title} onChange={(e) => setNewRecipe({ ...newRecipe, title: e.target.value })} />
            <input type="text" placeholder="Ingredients" value={newRecipe.ingredients} onChange={(e) => setNewRecipe({ ...newRecipe, ingredients: e.target.value })} />
            <button onClick={handleAddRecipe}>Add</button>

            <h2>Search & Filter</h2>
            <input type="text" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
            <button onClick={fetchRecipes}>Search</button>

            {recipes.map((recipe) => (
                <div key={recipe.id}>
                    <h3>{recipe.title}</h3>
                    <p>{recipe.ingredients}</p>
                    <button onClick={() => handleDelete(recipe.id)}>Delete</button>
                    <button onClick={() => setEditingRecipe(recipe.id)}>Edit</button>
                </div>
            ))}
        </div>
    );
}

export default RecipeList;
