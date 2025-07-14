"use client"

import { useState, useEffect } from 'react'
import { CampData } from '@/lib/types'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Pencil, Trash, Check, X, Search, Plus } from "lucide-react"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export default function AdminPage() {
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Camp data state
  const [camps, setCamps] = useState<CampData[]>([])
  const [filteredCamps, setFilteredCamps] = useState<CampData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  // Edit state
  const [isEditing, setIsEditing] = useState(false)
  const [editingCamp, setEditingCamp] = useState<Partial<CampData> | null>(null)
  const [isAdding, setIsAdding] = useState(false)

  // Handle login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setLoginError('')

    try {
      // Call auth API
      const response = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      })
      
      const data = await response.json()
      
      if (response.ok && data.success) {
        setIsAuthenticated(true)
      } else {
        setLoginError(data.message || 'Invalid credentials')
      }
    } catch (error) {
      setLoginError('An error occurred during login')
      console.error('Login error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch camp data
  useEffect(() => {
    if (isAuthenticated) {
      fetchCamps()
    }
  }, [isAuthenticated])

  const fetchCamps = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/camps')
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch camps')
      }
      
      const data = await response.json()

      if (!data || data.length === 0) {
        setError('No camps found in the database')
        return
      }

      setCamps(data)
      setFilteredCamps(data)
    } catch (err) {
      setError(`An unexpected error occurred: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setLoading(false)
    }
  }

  // Search functionality
  useEffect(() => {
    // If search term is empty, show all camps
    if (!searchTerm) {
      setFilteredCamps(camps)
      return
    }
    
    // Debounce search to avoid too many API calls
    const debounceTimer = setTimeout(() => {
      performSearch(searchTerm)
    }, 300)
    
    return () => clearTimeout(debounceTimer)
  }, [searchTerm, camps])
  
  // Function to perform search via API
  const performSearch = async (term: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/camps/search?term=${term}&sort=${sortOrder}`)
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to search camps')
      }
      
      const data = await response.json()
      setFilteredCamps(data)
    } catch (err) {
      setError(`Search error: ${err instanceof Error ? err.message : String(err)}`)
      // Fallback to client-side filtering if API fails
      const filtered = camps.filter(camp => 
        camp.camp_name.toLowerCase().includes(term.toLowerCase())
      )
      setFilteredCamps(filtered)
    } finally {
      setLoading(false)
    }
  }

  // Sort functionality
  const handleSort = () => {
    const newOrder = sortOrder === 'asc' ? 'desc' : 'asc'
    setSortOrder(newOrder)
    
    const sorted = [...filteredCamps].sort((a, b) => {
      if (newOrder === 'asc') {
        return a.camp_name.localeCompare(b.camp_name)
      } else {
        return b.camp_name.localeCompare(a.camp_name)
      }
    })
    
    setFilteredCamps(sorted)
  }

  // Handle edit camp
  const handleEditClick = (camp: CampData) => {
    setEditingCamp(camp)
    setIsEditing(true)
  }

  // Handle delete camp
  const handleDeleteClick = async (campId: number) => {
    if (window.confirm('Are you sure you want to delete this camp?')) {
      try {
        setLoading(true)
        const response = await fetch(`/api/admin/camps?id=${campId}`, {
          method: 'DELETE',
        })
        
        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to delete camp')
        }

        // Refresh the camp list
        fetchCamps()
      } catch (err) {
        setError(`An unexpected error occurred: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        setLoading(false)
      }
    }
  }

  // Handle save (update or add) camp
  const handleSaveCamp = async () => {
    if (!editingCamp) return

    try {
      setLoading(true)
      
      if (isAdding) {
        // Add new camp
        const response = await fetch('/api/admin/camps', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(editingCamp),
        })
        
        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to create camp')
        }
      } else {
        // Update existing camp
        const response = await fetch('/api/admin/camps', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(editingCamp),
        })
        
        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to update camp')
        }
      }

      // Reset states and refresh
      setIsEditing(false)
      setIsAdding(false)
      setEditingCamp(null)
      fetchCamps()
    } catch (err) {
      setError(`An unexpected error occurred: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setLoading(false)
    }
  }

  // Handle add new camp
  const handleAddClick = () => {
    setEditingCamp({
      camp_name: '',
      program_name: '',
      website: '',
      minage: 0,
      maxage: 18,
      agegroup: '',
      camptype: '',
      duration: '',
      minprice: 0,
      food_provided: '',
      address: '',
      town: '',
      state: '',
      phonenumber: '',
      email_address: '',
      activitiesoffered: '',
      description: '',
    })
    setIsAdding(true)
    setIsEditing(true)
  }

  // Handle input change for editing
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setEditingCamp(prev => {
      if (!prev) return prev
      return {
        ...prev,
        [name]: value
      }
    })
  }

  // Render login form
  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-md">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h1 className="text-2xl font-bold text-gray-800 mb-6">Admin Login</h1>
          {loginError && (
            <div className="bg-red-100 text-red-800 p-3 rounded-md mb-4">
              {loginError}
            </div>
          )}
          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div className="mb-6">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Logging in...
                </>
              ) : (
                "Login"
              )}
            </Button>
          </form>
        </div>
      </div>
    )
  }

  // Admin dashboard UI
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Camp Database Management</h1>
          <Button onClick={() => setIsAuthenticated(false)}>Logout</Button>
        </div>

        {error && (
          <div className="bg-red-100 text-red-800 p-3 rounded-md mb-4">
            {error}
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setError(null)} 
              className="ml-2"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        <div className="flex justify-between mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by camp name..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handleSort}
            >
              Sort by Name {sortOrder === 'asc' ? '↑' : '↓'}
            </Button>
            <Button 
              onClick={handleAddClick}
              className="flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add New Camp
            </Button>
          </div>
        </div>

        {isEditing && editingCamp && (
          <div className="bg-gray-100 p-4 rounded-lg mb-6">
            <h2 className="text-xl font-bold mb-4">
              {isAdding ? "Add New Camp" : "Edit Camp"}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="camp_name">Camp Name</Label>
                <Input
                  id="camp_name"
                  name="camp_name"
                  value={editingCamp.camp_name || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="program_name">Program Name</Label>
                <Input
                  id="program_name"
                  name="program_name"
                  value={editingCamp.program_name || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="camptype">Camp Type</Label>
                <Input
                  id="camptype"
                  name="camptype"
                  value={editingCamp.camptype || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  name="website"
                  value={editingCamp.website || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="minprice">Price</Label>
                <Input
                  id="minprice"
                  name="minprice"
                  type="number"
                  value={editingCamp.minprice || 0}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="duration">Duration</Label>
                <Input
                  id="duration"
                  name="duration"
                  value={editingCamp.duration || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="town">Town</Label>
                <Input
                  id="town"
                  name="town"
                  value={editingCamp.town || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  name="state"
                  value={editingCamp.state || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  name="address"
                  value={editingCamp.address || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="minage">Min Age</Label>
                <Input
                  id="minage"
                  name="minage"
                  type="number"
                  value={editingCamp.minage || 0}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="maxage">Max Age</Label>
                <Input
                  id="maxage"
                  name="maxage"
                  type="number"
                  value={editingCamp.maxage || 0}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="agegroup">Age Group</Label>
                <Input
                  id="agegroup"
                  name="agegroup"
                  value={editingCamp.agegroup || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="phonenumber">Phone Number</Label>
                <Input
                  id="phonenumber"
                  name="phonenumber"
                  value={editingCamp.phonenumber || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="email_address">Email Address</Label>
                <Input
                  id="email_address"
                  name="email_address"
                  value={editingCamp.email_address || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="food_provided">Food Provided</Label>
                <Input
                  id="food_provided"
                  name="food_provided"
                  value={editingCamp.food_provided || ''}
                  onChange={handleInputChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="activitiesoffered">Activities Offered</Label>
                <Textarea
                  id="activitiesoffered"
                  name="activitiesoffered"
                  value={editingCamp.activitiesoffered || ''}
                  onChange={(e) => {
                    setEditingCamp(prev => {
                      if (!prev) return prev;
                      return {
                        ...prev,
                        activitiesoffered: e.target.value
                      };
                    });
                  }}
                  className="mt-1 min-h-[80px]"
                  placeholder="Enter activities separated by commas"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={editingCamp.description || ''}
                  onChange={(e) => {
                    setEditingCamp(prev => {
                      if (!prev) return prev;
                      return {
                        ...prev,
                        description: e.target.value
                      };
                    });
                  }}
                  className="mt-1 min-h-[100px]"
                />
              </div>
            </div>
            <div className="flex justify-end mt-4 space-x-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsEditing(false)
                  setIsAdding(false)
                  setEditingCamp(null)
                }}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSaveCamp}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Save
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {loading && !isEditing ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableCaption>List of all camps in the database</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Ages</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Website</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCamps.map((camp) => (
                  <TableRow key={camp.campid}>
                    <TableCell>{camp.campid}</TableCell>
                    <TableCell className="font-medium">{camp.camp_name}</TableCell>
                    <TableCell>{camp.camptype}</TableCell>
                    <TableCell>{camp.minage}-{camp.maxage}</TableCell>
                    <TableCell>${camp.minprice}</TableCell>
                    <TableCell>{camp.town}, {camp.state}</TableCell>
                    <TableCell>{camp.phonenumber || camp.email_address || "-"}</TableCell>
                    <TableCell>{camp.website ? <a href={camp.website.startsWith('http') ? camp.website : `http://${camp.website}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Visit</a> : "-"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleEditClick(camp)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => handleDeleteClick(camp.campid)}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  )
} 