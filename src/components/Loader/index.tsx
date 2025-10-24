import React from 'react';
import styles from './Loader.module.scss';
import LoaderAnimation from '../LoaderAnimation';
interface LoaderProps {
  text?: string;
  className?: string;
}

export const Loader: React.FC<LoaderProps> = ({ 
  text = "Loading...", 
  className = "" 
}) => {
  return (
    <div className={`${styles.loaderContainer} ${className}`}>
      {text && <p className={styles.loadingText}>{text}</p>}
      <LoaderAnimation />
      {/* <div className={styles.progressBar}>
        <div className={styles.progressTrack}>
          <div className={styles.progressSegments}>
            <div className={`${styles.segment} ${styles.segment1}`}></div>
            <div className={`${styles.segment} ${styles.segment2}`}></div>
            <div className={`${styles.segment} ${styles.segment3}`}></div>
            <div className={`${styles.segment} ${styles.segment4}`}></div>
            <div className={`${styles.segment} ${styles.segment5}`}></div>
            <div className={`${styles.segment} ${styles.segment6}`}></div>
            <div className={`${styles.segment} ${styles.segment7}`}></div>
            <div className={`${styles.segment} ${styles.segment8}`}></div>
            <div className={`${styles.segment} ${styles.segment9}`}></div>
            <div className={`${styles.segment} ${styles.segment10}`}></div>
          </div>
        </div>
      </div> */}
    </div>
  );
};

export default Loader; 