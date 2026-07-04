import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  AppBar, 
  Toolbar, 
  Typography, 
  Button, 
  TextField, 
  Card, 
  CardContent, 
  CardMedia, 
  CardActions, 
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  LinearProgress,
  Snackbar,
  Alert,
  Grid,
  Box,
  CssBaseline,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { 
  Add as AddIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon, 
  AccountCircle as AccountIcon,
  ExitToApp as LogoutIcon,
  Search as SearchIcon
} from '@mui/icons-material';
import { createTheme, ThemeProvider } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function App() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [recipes, setRecipes] = useState([]);
  const [filteredRecipes, setFilteredRecipes] = useState([]);
  const [title, setTitle] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [instructions, setInstructions] = useState('');
  const [editId, setEditId] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [filterIngredient, setFilterIngredient] = useState('');
  const [image, setImage] = useState(null);
  const [previewImage, setPreviewImage] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [expandedRecipes, setExpandedRecipes] = useState({});

  const toggleExpand = (recipeId) => {
    setExpandedRecipes(prev => ({
      ...prev,
      [recipeId]: !prev[recipeId]
    }));
  };

  const fetchRecipes = async () => {
    try {
      const response = await axios.get('http://localhost:5000/recipes');
      setRecipes(response.data.recipes || []);
    } catch (err) {
      setError('Failed to fetch recipes');
      console.error(err);
    }
  };

  const filterAndSortRecipes = useCallback(() => {
    let updatedRecipes = [...recipes];
    
    if (searchQuery.trim()) {
      updatedRecipes = updatedRecipes.filter(recipe =>
        recipe.title.toLowerCase().includes(searchQuery.toLowerCase().trim())
      );
    }

    if (filterIngredient) {
      updatedRecipes = updatedRecipes.filter(recipe =>
        recipe.ingredients.toLowerCase().includes(filterIngredient.toLowerCase())
      );
    }

    updatedRecipes.sort((a, b) =>
      sortOrder === 'asc' ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title)
    );

    setFilteredRecipes(updatedRecipes);
  }, [recipes, searchQuery, sortOrder, filterIngredient]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchRecipes();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    filterAndSortRecipes();
  }, [filterAndSortRecipes]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be less than 5MB');
      return;
    }
    
    setError(null);
    setImage(file);
    setPreviewImage(URL.createObjectURL(file));
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      if (isRegister) {
        await axios.post('http://localhost:5000/register', { username, email, password });
        showSnackbar('Registration successful! Please login.');
        setIsRegister(false);
        setUsername('');
      } else {
        const response = await axios.post('http://localhost:5000/login', { email, password });
        if (response.data.message === 'Login successful') {
          setIsAuthenticated(true);
          setError(null);
          showSnackbar('Login successful!');
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login/Register failed');
    }
  };

  const resetForm = () => {
    setTitle('');
    setIngredients('');
    setInstructions('');
    setEditId(null);
    setImage(null);
    setPreviewImage('');
    setUploadProgress(0);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    resetForm();
    showSnackbar('Logged out successfully');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('ingredients', ingredients);
      formData.append('instructions', instructions);
      if (image) formData.append('image', image);

      const config = {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(percentCompleted);
        }
      };

      if (editId) {
        await axios.put(`http://localhost:5000/update-recipe/${editId}`, formData, config);
        showSnackbar('Recipe updated successfully!');
      } else {
        await axios.post('http://localhost:5000/add-recipe', formData, config);
        showSnackbar('Recipe added successfully!');
      }
      
      resetForm();
      await fetchRecipes();
      setOpenDialog(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    } finally {
      setUploadProgress(0);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/delete-recipe/${id}`);
      showSnackbar('Recipe deleted successfully!');
      await fetchRecipes();
    } catch (err) {
      setError('Failed to delete recipe');
    }
  };

  const handleEdit = (recipe) => {
    setTitle(recipe.title);
    setIngredients(recipe.ingredients);
    setInstructions(recipe.instructions);
    setEditId(recipe.id);
    setPreviewImage(recipe.image_path ? `http://localhost:5000/${recipe.image_path}` : '');
    setOpenDialog(true);
  };

  const getUniqueIngredients = () => {
    const allIngredients = recipes.flatMap(recipe => 
      recipe.ingredients.split(',').map(ing => ing.trim().toLowerCase())
    );
    return [...new Set(allIngredients)].filter(Boolean);
  };

  const showSnackbar = (message) => {
    setSnackbarMessage(message);
    setOpenSnackbar(true);
  };

  const handleCloseSnackbar = () => {
    setOpenSnackbar(false);
  };

  if (!isAuthenticated) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AppBar position="static">
          <Toolbar>
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              Recipe App
            </Typography>
            <IconButton color="inherit">
              <AccountIcon />
            </IconButton>
          </Toolbar>
        </AppBar>

        <Box
          sx={{
            maxWidth: 400,
            mx: 'auto',
            mt: 8,
            p: 3,
          }}
        >
          <Typography variant="h5" gutterBottom>
            {isRegister ? 'Register' : 'Login'}
          </Typography>
          
          <Box component="form" onSubmit={handleAuth} sx={{ mt: 2 }}>
            {isRegister && (
              <TextField
                label="Username"
                variant="outlined"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                fullWidth
                margin="normal"
              />
            )}
            <TextField
              label="Email"
              variant="outlined"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
              margin="normal"
            />
            <TextField
              label="Password"
              variant="outlined"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              margin="normal"
            />
            <Button 
              type="submit" 
              variant="contained" 
              color="primary"
              fullWidth
              sx={{ mt: 2 }}
            >
              {isRegister ? 'Register' : 'Login'}
            </Button>
            <Button 
              onClick={() => setIsRegister(!isRegister)}
              color="secondary"
              fullWidth
              sx={{ mt: 1 }}
            >
              {isRegister ? 'Already have an account? Login' : 'New here? Register'}
            </Button>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Recipe Management
          </Typography>
          <Button 
            color="inherit" 
            startIcon={<LogoutIcon />}
            onClick={handleLogout}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Box sx={{ p: 2 }}>
        <Box sx={{ 
          display: 'flex', 
          gap: 2, 
          mb: 2,
          flexWrap: 'wrap'
        }}>
          <TextField
            label="Search recipes"
            variant="outlined"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon color="action" />,
            }}
            sx={{ flexGrow: 1, minWidth: 150 }}
          />
          <FormControl variant="outlined" sx={{ minWidth: 150 }}>
            <InputLabel>Sort Order</InputLabel>
            <Select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              label="Sort Order"
            >
              <MenuItem value="asc">A-Z</MenuItem>
              <MenuItem value="desc">Z-A</MenuItem>
            </Select>
          </FormControl>
          <FormControl variant="outlined" sx={{ minWidth: 150 }}>
            <InputLabel>Filter by Ingredient</InputLabel>
            <Select
              value={filterIngredient}
              onChange={(e) => setFilterIngredient(e.target.value)}
              label="Filter by Ingredient"
            >
              <MenuItem value="">All Ingredients</MenuItem>
              {getUniqueIngredients().map((ingredient, index) => (
                <MenuItem key={index} value={ingredient}>
                  {ingredient.charAt(0).toUpperCase() + ingredient.slice(1)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={() => {
            resetForm();
            setOpenDialog(true);
          }}
          sx={{ mb: 2 }}
        >
          Add Recipe
        </Button>

        <Grid container spacing={2} justifyContent="center">
          {filteredRecipes.length > 0 ? (
            filteredRecipes.map((recipe) => (
              <Grid item xs={12} sm={8} md={6} lg={4} key={recipe.id} sx={{ maxWidth: 350 }}>
                <Card sx={{ 
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s',
                  '&:hover': {
                    transform: 'scale(1.02)'
                  }
                }}>
                  {recipe.image_path ? (
                    <CardMedia
                      component="img"
                      sx={{
                        height: 150,
                        width: '100%',
                        objectFit: 'cover'
                      }}
                      image={`http://localhost:5000/${recipe.image_path}`}
                      alt={recipe.title}
                    />
                  ) : (
                    <Box sx={{ 
                      height: 150,
                      width: '100%',
                      bgcolor: 'grey.200',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Typography color="text.secondary">No Image</Typography>
                    </Box>
                  )}
                  <CardContent sx={{ flexGrow: 1, overflow: 'hidden' }}>
                    <Typography gutterBottom variant="h6" component="h2" noWrap>
                      {recipe.title}
                    </Typography>
                    <Typography 
                      variant="body2" 
                      color="text.secondary" 
                      paragraph
                      sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: expandedRecipes[recipe.id] ? 'unset' : 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        fontSize: '0.875rem'
                      }}
                    >
                      <strong>Ingredients:</strong> {recipe.ingredients}
                    </Typography>
                    <Typography 
                      variant="body2" 
                      color="text.secondary" 
                      paragraph
                      sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: expandedRecipes[recipe.id] ? 'unset' : 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        fontSize: '0.875rem'
                      }}
                    >
                      <strong>Instructions:</strong> {recipe.instructions}
                    </Typography>
                    <Button 
                      size="small" 
                      onClick={() => toggleExpand(recipe.id)}
                      sx={{ mt: 1, fontSize: '0.75rem' }}
                    >
                      {expandedRecipes[recipe.id] ? 'Show Less' : 'Show More'}
                    </Button>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'space-between', mt: 'auto', p: 1 }}>
                    <Button 
                      size="small" 
                      color="primary"
                      startIcon={<EditIcon fontSize="small" />}
                      onClick={() => handleEdit(recipe)}
                      sx={{ fontSize: '0.75rem' }}
                    >
                      Edit
                    </Button>
                    <Button 
                      size="small" 
                      color="error"
                      startIcon={<DeleteIcon fontSize="small" />}
                      onClick={() => handleDelete(recipe.id)}
                      sx={{ fontSize: '0.75rem' }}
                    >
                      Delete
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))
          ) : (
            <Grid item xs={12}>
              <Typography variant="body1" textAlign="center">
                No recipes found. Add some recipes to get started!
              </Typography>
            </Grid>
          )}
        </Grid>
      </Box>

      <Dialog 
        open={openDialog} 
        onClose={() => setOpenDialog(false)} 
        maxWidth="sm" 
        fullWidth
      >
        <DialogTitle>{editId ? 'Edit Recipe' : 'Add New Recipe'}</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
            <TextField
              label="Title"
              variant="outlined"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              fullWidth
              margin="normal"
              size="small"
            />
            <TextField
              label="Ingredients (comma separated)"
              variant="outlined"
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              required
              multiline
              rows={3}
              fullWidth
              margin="normal"
              size="small"
            />
            <TextField
              label="Instructions"
              variant="outlined"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              required
              multiline
              rows={6}
              fullWidth
              margin="normal"
              size="small"
            />
            
            <input
              accept="image/*"
              style={{ display: 'none' }}
              id="recipe-image-upload"
              type="file"
              onChange={handleImageChange}
            />
            <label htmlFor="recipe-image-upload">
              <Button variant="outlined" component="span" fullWidth sx={{ mt: 2 }} size="small">
                Upload Recipe Image (max 5MB)
              </Button>
            </label>
            
            {uploadProgress > 0 && uploadProgress < 100 && (
              <LinearProgress 
                variant="determinate" 
                value={uploadProgress} 
                sx={{ mt: 2 }}
              />
            )}
            
            {previewImage && (
              <Box sx={{ mt: 2 }}>
                <CardMedia
                  component="img"
                  height="150"
                  image={previewImage}
                  alt="Recipe preview"
                  sx={{ objectFit: 'cover', borderRadius: 1 }}
                />
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)} color="secondary" size="small">
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            color="primary"
            variant="contained"
            disabled={uploadProgress > 0 && uploadProgress < 100}
            size="small"
          >
            {editId ? 'Update Recipe' : 'Add Recipe'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={openSnackbar}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert onClose={handleCloseSnackbar} severity="success" sx={{ width: '100%' }}>
          {snackbarMessage}
        </Alert>
      </Snackbar>

      {error && (
        <Snackbar
          open={!!error}
          autoHideDuration={6000}
          onClose={() => setError(null)}
        >
          <Alert onClose={() => setError(null)} severity="error" sx={{ width: '100%' }}>
            {error}
          </Alert>
        </Snackbar>
      )}
    </ThemeProvider>
  );
}

export default App;