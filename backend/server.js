// server.js - Backend Server with Discord Bot and View Tracking
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const { startBot, getUserStatus } = require('./bot');
const {
  trackView,
  getTotalViews,
  getUniqueVisitors,
  getViews,
  getViewsByIP,
  getRecentViews,
  hasRecentVisit
} = require('./database');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "../FRONTEND")));
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../FRONTEND/index.html"));
});


// Helper function to get IP address
function getClientIP(req) {
  return req.headers['x-forwarded-for']?.split(',')[0].trim() || 
         req.headers['x-real-ip'] || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress;
}

// ==================== SERVER STATUS ENDPOINT ====================

// Check if backend is running
app.get('/api/status', (req, res) => {
  res.json({ status: 'online' });
});

// ==================== DISCORD USER STATUS ENDPOINT ====================

// Get user status
app.get('/api/user', (req, res) => {
  res.json(getUserStatus());
});

// ==================== VIEW TRACKING ENDPOINTS ====================

// Track a page view
app.post('/api/track-view', async (req, res) => {
  try {
    const ipAddress = getClientIP(req);
    const userAgent = req.headers['user-agent'];

    // Prevent spam by checking recent visits (5 minute cooldown)
    const hasRecent = await hasRecentVisit(ipAddress, 5);
    
    if (hasRecent) {
      // Don't track duplicate views within 5 minutes
      const totalViews = await getTotalViews();
      return res.json({ 
        success: true, 
        totalViews,
        tracked: false,
        message: 'Recent visit detected'
      });
    }

    // Track the view
    await trackView(ipAddress, userAgent);
    const totalViews = await getTotalViews();

    res.json({ 
      success: true, 
      totalViews,
      tracked: true
    });
  } catch (error) {
    console.error('Error tracking view:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to track view' 
    });
  }
});

// Get total view count
app.get('/api/views/total', async (req, res) => {
  try {
    const totalViews = await getTotalViews();
    res.json({ totalViews });
  } catch (error) {
    console.error('Error getting total views:', error);
    res.status(500).json({ error: 'Failed to get view count' });
  }
});

// Get unique visitor count
app.get('/api/views/unique', async (req, res) => {
  try {
    const uniqueVisitors = await getUniqueVisitors();
    res.json({ uniqueVisitors });
  } catch (error) {
    console.error('Error getting unique visitors:', error);
    res.status(500).json({ error: 'Failed to get unique visitors' });
  }
});

// Get view statistics
app.get('/api/views/stats', async (req, res) => {
  try {
    const [totalViews, uniqueVisitors, recentViews] = await Promise.all([
      getTotalViews(),
      getUniqueVisitors(),
      getRecentViews(24)
    ]);

    res.json({
      totalViews,
      uniqueVisitors,
      viewsLast24Hours: recentViews
    });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ error: 'Failed to get statistics' });
  }
});

// Get all views (admin endpoint - NEEDS authentication added)
// app.get('/api/views/all', async (req, res) => {
//   try {
//     const limit = parseInt(req.query.limit) || 100;
//     const offset = parseInt(req.query.offset) || 0;
    
//     const views = await getViews(limit, offset);
//     const totalViews = await getTotalViews();

//     res.json({
//       views,
//       totalViews,
//       limit,
//       offset
//     });
//   } catch (error) {
//     console.error('Error getting views:', error);
//     res.status(500).json({ error: 'Failed to get views' });
//   }
// });

// Get views by IP (admin endpoint - NEEDS authentication added)
// app.get('/api/views/ip/:ip', async (req, res) => {
//   try {
//     const ipAddress = req.params.ip;
//     const views = await getViewsByIP(ipAddress);

//     res.json({
//       ipAddress,
//       visitCount: views.length,
//       visits: views
//     });
//   } catch (error) {
//     console.error('Error getting views by IP:', error);
//     res.status(500).json({ error: 'Failed to get views by IP' });
//   }
// });

// ==================== START SERVER ====================

// app.listen(PORT, () => {
//   console.log(`Server running on http://localhost:${PORT}`);
//   console.log(`Visit: http://localhost:${PORT}/api/user`);
//   console.log(`View tracking enabled at: http://localhost:${PORT}/api/track-view`);
//   startBot();
// });
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
  startBot();
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  process.exit(0);
});