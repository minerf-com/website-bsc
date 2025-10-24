# Docker MongoDB Setup for MinerF

This guide explains how to set up MongoDB using Docker for the MinerF application. This approach provides an isolated, consistent, and easily manageable MongoDB instance for development.

## 🚀 Quick Start

### Prerequisites

1. **Docker Desktop** installed and running
   - [Download Docker Desktop](https://www.docker.com/products/docker-desktop/)
   - Ensure Docker is running before proceeding

2. **Docker Compose** (included with Docker Desktop)

### 1. Start MongoDB

```bash
# Option 1: Using the management script (recommended)
./scripts/mongodb-docker.sh start

# Option 2: Using Docker Compose directly
docker-compose up -d
```

### 2. Verify Setup

The script will show you:
- ✅ MongoDB running on `http://localhost:27017`
- 🌐 Mongo Express (Web UI) on `http://localhost:8081`

### 3. Test Connection

Your Next.js app should now connect to MongoDB automatically using the connection string in `.env.local`.

## 📋 What's Included

### Services

1. **MongoDB 7.0**
   - Port: `27017`
   - Database: `minerf`
   - Admin user: `admin` / `password123`
   - App user: `minerf_user` / `minerf_password`

2. **Mongo Express** (Web UI)
   - Port: `8081`
   - Username: `admin`
   - Password: `admin123`
   - Direct link: http://localhost:8081

### Features

- ✅ **Persistent Data**: Data survives container restarts
- ✅ **Authentication**: Secure user setup
- ✅ **Validation**: Schema validation for collections
- ✅ **Indexes**: Optimized for performance
- ✅ **Web UI**: Easy database management
- ✅ **Backup/Restore**: Built-in data management

## 🛠️ Management Commands

### Using the Management Script

```bash
# Start MongoDB
./scripts/mongodb-docker.sh start

# Stop MongoDB
./scripts/mongodb-docker.sh stop

# Restart MongoDB
./scripts/mongodb-docker.sh restart

# Check status
./scripts/mongodb-docker.sh status

# View logs
./scripts/mongodb-docker.sh logs

# Connect to MongoDB shell
./scripts/mongodb-docker.sh shell

# Create backup
./scripts/mongodb-docker.sh backup

# Restore from backup
./scripts/mongodb-docker.sh restore backups/minerf-backup-20231201-120000.gz

# Clean up (removes all data!)
./scripts/mongodb-docker.sh cleanup
```

### Using Docker Compose Directly

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f mongodb

# Remove everything including data
docker-compose down -v
```

## 🔧 Configuration

### Environment Variables

The `.env.local` file is configured to use the Docker MongoDB:

```bash
MONGODB_URI=mongodb://minerf_user:minerf_password@localhost:27017/minerf?authSource=minerf
```

### Database Structure

The setup automatically creates:

#### Collections
- `users` - User authentication and profiles
- `games` - Game information and statistics

#### Indexes
- User address (unique)
- Game creator and status
- Performance optimization indexes

#### Validation
- Required fields validation
- Data type enforcement
- Business rule validation

## 🌐 Web Interface (Mongo Express)

Access the web interface at http://localhost:8081

**Login Credentials:**
- Username: `admin`
- Password: `admin123`

**Features:**
- Browse collections and documents
- Run queries and aggregations
- View indexes and statistics
- Import/export data
- Real-time monitoring

## 💾 Data Management

### Backups

```bash
# Create automatic backup
./scripts/mongodb-docker.sh backup

# Backups are stored in ./backups/ directory
# Format: minerf-backup-YYYYMMDD-HHMMSS.gz
```

### Restore

```bash
# Restore from backup file
./scripts/mongodb-docker.sh restore backups/your-backup-file.gz
```

### Data Persistence

- Data is stored in Docker volume `minerf_mongodb_data`
- Survives container restarts and updates
- Only removed with `cleanup` command or `docker-compose down -v`

## 🔍 Monitoring & Debugging

### Check Container Status

```bash
# Using management script
./scripts/mongodb-docker.sh status

# Using Docker directly
docker-compose ps
```

### View Logs

```bash
# Real-time logs
./scripts/mongodb-docker.sh logs

# Or with Docker
docker-compose logs -f mongodb
```

### Connect to MongoDB Shell

```bash
# Using management script
./scripts/mongodb-docker.sh shell

# Or directly
docker exec -it minerf-mongodb mongosh -u minerf_user -p minerf_password --authenticationDatabase minerf minerf
```

### Common MongoDB Commands

```javascript
// Show databases
show dbs

// Use minerf database
use minerf

// Show collections
show collections

// Count users
db.users.countDocuments()

// Count games
db.games.countDocuments()

// Find all users
db.users.find().pretty()

// Find games by status
db.games.find({status: "active"}).pretty()

// Show indexes
db.users.getIndexes()
db.games.getIndexes()
```

## 🚨 Troubleshooting

### Common Issues

1. **Port 27017 already in use**
   ```bash
   # Check what's using the port
   lsof -i :27017
   
   # Stop local MongoDB if running
   brew services stop mongodb-community
   ```

2. **Docker not running**
   ```bash
   # Start Docker Desktop
   # Or check Docker status
   docker info
   ```

3. **Permission denied on script**
   ```bash
   chmod +x scripts/mongodb-docker.sh
   ```

4. **Connection refused**
   ```bash
   # Check if containers are running
   docker-compose ps
   
   # Restart if needed
   ./scripts/mongodb-docker.sh restart
   ```

### Reset Everything

If you need to start fresh:

```bash
# Stop and remove everything
./scripts/mongodb-docker.sh cleanup

# Start fresh
./scripts/mongodb-docker.sh start
```

## 🔒 Security Notes

### Development Setup
- Uses simple passwords for development
- Admin access enabled for debugging
- Network access from localhost only

### Production Considerations
- Change all default passwords
- Use environment variables for secrets
- Restrict network access
- Enable SSL/TLS
- Regular backups
- Monitor access logs

## 📊 Performance

### Optimizations Included
- Proper indexing for common queries
- Connection pooling via Mongoose
- Efficient aggregation pipelines
- Schema validation at database level

### Monitoring
- Use Mongo Express for real-time monitoring
- Check slow query logs
- Monitor connection counts
- Track collection sizes

## 🔄 Updates & Maintenance

### Updating MongoDB Version

1. Update version in `docker-compose.yml`
2. Backup your data first
3. Restart containers

```bash
./scripts/mongodb-docker.sh backup
./scripts/mongodb-docker.sh restart
```

### Regular Maintenance

```bash
# Weekly backup
./scripts/mongodb-docker.sh backup

# Check disk usage
docker system df

# Clean up unused images
docker system prune
```

## 🎯 Next Steps

After setting up MongoDB:

1. **Test the connection** by starting your Next.js app
2. **Sign in with your wallet** to create your first user
3. **Launch a test game** to verify the complete flow
4. **Explore the data** using Mongo Express
5. **Set up regular backups** for important data

---

For questions or issues, check the logs with `./scripts/mongodb-docker.sh logs` or connect to the shell for debugging. 