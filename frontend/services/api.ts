export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
export const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/api/ws';

export interface UserResponse {
  id: string;
  name: string;
  github_username: string;
  github_followers: number;
  github_public_repos: number;
  weekly_momentum: number;
  tier: string;
  total_commits: number;
  claimed: boolean;
}

export interface BuildersListResponse {
  total: number;
  page: number;
  limit: number;
  builders: UserResponse[];
}

export interface RepositoryResponse {
  id: string;
  name: string;
  description?: string;
  url: string;
  stars: number;
  is_pinned: boolean;
  is_top_project: boolean;
}

export interface DetailedBuilderProfile extends UserResponse {
  repositories: RepositoryResponse[];
  skills: any[];
  activities: any[];
}

export async function fetchFeed(search?: string, sort: string = 'momentum', stack?: string): Promise<any> {
  try {
    const searchParams = new URLSearchParams({ limit: '20', sort });
    if (search) searchParams.append('search', search);
    if (stack) searchParams.append('stack', stack);

    const res = await fetch(`${API_BASE_URL}/feed?${searchParams.toString()}`, {
      next: { revalidate: (search || sort !== 'momentum' || stack) ? 0 : 60 } // Don't cache custom queries
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Failed to fetch feed: ${res.status} ${res.statusText} - ${text}`);
    }
    return await res.json();
  } catch (error) {
    console.error("Error fetching feed", error);
    return null;
  }
}

export const feedApi = {
  getFeed: async ({ sort = 'momentum', page = 1, limit = 20, search = '' } = {}) => {
    try {
      const searchParams = new URLSearchParams({ sort, page: page.toString(), limit: limit.toString() });
      if (search) searchParams.append('search', search);
      
      const res = await fetch(`${API_BASE_URL}/feed?${searchParams.toString()}`);
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Failed to fetch feed: ${res.status} ${res.statusText} - ${text}`);
      }
      return await res.json();
    } catch (error) {
      console.error("Error fetching feed", error);
      return null;
    }
  },
  getTrending: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/feed/trending`);
      if (!res.ok) throw new Error('Failed to fetch trending');
      return await res.json();
    } catch (error) {
      console.error("Error fetching trending", error);
      return null;
    }
  },
  getCategories: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/feed/categories`);
      if (!res.ok) throw new Error('Failed to fetch categories');
      return await res.json();
    } catch (error) {
      console.error("Error fetching categories", error);
      return null;
    }
  },
  getStats: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/feed/stats`);
      if (!res.ok) throw new Error('Failed to fetch stats');
      return await res.json();
    } catch (error) {
      console.error("Error fetching stats", error);
      return null;
    }
  }
};

export async function fetchUserProfile(username: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE_URL}/users/${username}`, {
      next: { revalidate: 60 }
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Failed to fetch profile for ${username}`);
    return await res.json();
  } catch (error) {
    console.error(`Error fetching profile for ${username}`, error);
    return null;
  }
}

export const usersApi = {
  getProfile: async (username: string) => {
    return await fetchUserProfile(username);
  },
  getActivity: async (username: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/users/${username}/activity`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Failed to fetch activity for ${username}`);
      return await res.json();
    } catch (error) {
      console.error(`Error fetching activity for ${username}`, error);
      return null;
    }
  },
  syncUser: async (username: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/users/${username}/sync`, { method: 'POST' });
      return await res.json();
    } catch (error) {
      console.error(`Error syncing user ${username}`, error);
      return null;
    }
  }
};

export const authApi = {
  getMe: async () => {
    try {
      const userId = localStorage.getItem('buildfeed_user_id');
      if (!userId) throw new Error('No user id');
      
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'x-user-id': userId
        }
      });
      if (!res.ok) throw new Error('Failed to fetch me');
      return await res.json();
    } catch (error) {
      console.error("Error fetching me", error);
      throw error;
    }
  }
};

export async function claimProfile(username: string, email: string) {
  const res = await fetch(`${API_BASE_URL}/users/${username}/claim`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      github_username: username,
      personal_email: email,
      simulate_success: true
    })
  });
  
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to claim profile');
  }
  
  return data;
}
