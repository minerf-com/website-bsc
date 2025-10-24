import React from 'react';
import Link from 'next/link';
import styles from './ProjectCard.module.scss';
import Button from '../Button';

interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  hashrate: string;
  path: string;
  image?: string;
  totalFacilities: string;
}

interface ProjectCardProps {
  project: Project;
  isConnected: boolean;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, isConnected }) => {
  const isComingSoon = project.status === 'Live Sell';


  return (
    <div className={`${styles.projectCard} ${isComingSoon ? styles.comingSoon : ''}`}>
      <div className={styles.cardContent}>
        <div className={styles.cardHeader}>
          <h2 className={styles.projectName}>
            {project.image && (
              <img src={project.image} alt={project.name} className={styles.projectImage} />
            )}
            {project.name}
          </h2>
          <div className={`${styles.statusBadge} ${styles[project.status.toLowerCase().replace(' ', '')]}`}>
            {project.status}
          </div>
        </div>

        <div className={styles.projectDescription}>
          {project.description}
        </div>
      </div>
      <div className={styles.cardFooter}>
        <div className={styles.projectStats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>NETWORK HASHRATE</span>
            <span className={styles.statValue}>{project.hashrate}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>TOTAL ROOMS</span>
            <span className={styles.statValue}>{project.totalFacilities}</span>
          </div>
        </div>
        <Button secondary fullWidth href={project.path}>
          View Game
        </Button>
      </div>
    </div>
  );
};

export default ProjectCard; 