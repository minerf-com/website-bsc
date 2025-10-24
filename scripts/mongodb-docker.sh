#!/bin/bash

# MongoDB Docker Management Script for MinerF
# This script provides easy commands to manage your MongoDB Docker setup

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${BLUE}=== $1 ===${NC}"
}

# Check if Docker is running
check_docker() {
    if ! docker info > /dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker first."
        exit 1
    fi
}

# Start MongoDB containers
start_mongodb() {
    print_header "Starting MongoDB with Docker"
    check_docker
    
    if [ ! -f "docker-compose.yml" ]; then
        print_error "docker-compose.yml not found. Please run this script from the project root."
        exit 1
    fi
    
    print_status "Starting MongoDB and Mongo Express containers..."
    docker-compose up -d
    
    print_status "Waiting for MongoDB to be ready..."
    sleep 10
    
    # Check if containers are running
    if docker-compose ps | grep -q "Up"; then
        print_status "✅ MongoDB is running!"
        print_status "📊 MongoDB: http://localhost:27017"
        print_status "🌐 Mongo Express: http://localhost:8081"
        print_status "   Username: admin"
        print_status "   Password: admin123"
    else
        print_error "Failed to start MongoDB containers"
        docker-compose logs
        exit 1
    fi
}

# Stop MongoDB containers
stop_mongodb() {
    print_header "Stopping MongoDB"
    check_docker
    
    print_status "Stopping MongoDB containers..."
    docker-compose down
    print_status "✅ MongoDB stopped"
}

# Restart MongoDB containers
restart_mongodb() {
    print_header "Restarting MongoDB"
    stop_mongodb
    start_mongodb
}

# Show MongoDB logs
show_logs() {
    print_header "MongoDB Logs"
    docker-compose logs -f mongodb
}

# Connect to MongoDB shell
connect_shell() {
    print_header "Connecting to MongoDB Shell"
    check_docker
    
    if ! docker-compose ps | grep -q "minerf-mongodb.*Up"; then
        print_error "MongoDB container is not running. Start it first with: $0 start"
        exit 1
    fi
    
    print_status "Connecting to MongoDB shell..."
    docker exec -it minerf-mongodb mongosh -u minerf_user -p minerf_password --authenticationDatabase minerf minerf
}

# Show container status
status() {
    print_header "Container Status"
    check_docker
    docker-compose ps
}

# Clean up (remove containers and volumes)
cleanup() {
    print_header "Cleaning Up MongoDB"
    print_warning "This will remove all MongoDB data. Are you sure? (y/N)"
    read -r response
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        print_status "Removing containers and volumes..."
        docker-compose down -v
        docker volume rm minerf_mongodb_data 2>/dev/null || true
        print_status "✅ Cleanup complete"
    else
        print_status "Cleanup cancelled"
    fi
}

# Backup database
backup() {
    print_header "Creating MongoDB Backup"
    check_docker
    
    if ! docker-compose ps | grep -q "minerf-mongodb.*Up"; then
        print_error "MongoDB container is not running. Start it first with: $0 start"
        exit 1
    fi
    
    BACKUP_DIR="./backups"
    BACKUP_FILE="minerf-backup-$(date +%Y%m%d-%H%M%S).gz"
    
    mkdir -p "$BACKUP_DIR"
    
    print_status "Creating backup: $BACKUP_FILE"
    docker exec minerf-mongodb mongodump --username minerf_user --password minerf_password --authenticationDatabase minerf --db minerf --gzip --archive=/tmp/backup.gz
    docker cp minerf-mongodb:/tmp/backup.gz "$BACKUP_DIR/$BACKUP_FILE"
    docker exec minerf-mongodb rm /tmp/backup.gz
    
    print_status "✅ Backup created: $BACKUP_DIR/$BACKUP_FILE"
}

# Restore database
restore() {
    print_header "Restoring MongoDB Backup"
    
    if [ -z "$1" ]; then
        print_error "Please specify backup file: $0 restore <backup-file>"
        exit 1
    fi
    
    if [ ! -f "$1" ]; then
        print_error "Backup file not found: $1"
        exit 1
    fi
    
    check_docker
    
    if ! docker-compose ps | grep -q "minerf-mongodb.*Up"; then
        print_error "MongoDB container is not running. Start it first with: $0 start"
        exit 1
    fi
    
    print_warning "This will overwrite existing data. Are you sure? (y/N)"
    read -r response
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        print_status "Restoring from: $1"
        docker cp "$1" minerf-mongodb:/tmp/restore.gz
        docker exec minerf-mongodb mongorestore --username minerf_user --password minerf_password --authenticationDatabase minerf --db minerf --gzip --archive=/tmp/restore.gz --drop
        docker exec minerf-mongodb rm /tmp/restore.gz
        print_status "✅ Restore complete"
    else
        print_status "Restore cancelled"
    fi
}

# Show help
show_help() {
    echo "MongoDB Docker Management Script for MinerF"
    echo ""
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  start     Start MongoDB containers"
    echo "  stop      Stop MongoDB containers"
    echo "  restart   Restart MongoDB containers"
    echo "  status    Show container status"
    echo "  logs      Show MongoDB logs"
    echo "  shell     Connect to MongoDB shell"
    echo "  backup    Create database backup"
    echo "  restore   Restore database from backup"
    echo "  cleanup   Remove containers and volumes (WARNING: deletes all data)"
    echo "  help      Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 start                    # Start MongoDB"
    echo "  $0 shell                    # Connect to MongoDB shell"
    echo "  $0 backup                   # Create backup"
    echo "  $0 restore backup.gz        # Restore from backup"
}

# Main script logic
case "${1:-help}" in
    start)
        start_mongodb
        ;;
    stop)
        stop_mongodb
        ;;
    restart)
        restart_mongodb
        ;;
    status)
        status
        ;;
    logs)
        show_logs
        ;;
    shell)
        connect_shell
        ;;
    backup)
        backup
        ;;
    restore)
        restore "$2"
        ;;
    cleanup)
        cleanup
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        print_error "Unknown command: $1"
        show_help
        exit 1
        ;;
esac 