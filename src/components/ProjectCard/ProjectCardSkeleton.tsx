import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import styles from './ProjectCard.module.scss';

export const ProjectCardSkeleton = () => {
  return (
    <div className={styles.projectCard}>
      <Skeleton height={32} width="70%" />
      <Skeleton height={20} width="80%" style={{ marginTop: '16px' }} />
      <Skeleton height={16} width="40%" style={{ marginTop: '32px' }} />
      <Skeleton height={24} width="50%" />
      <div className={styles.buttonLoader}>
        <Skeleton height={48} width="100%" />
      </div>
    </div>
  );
}; 