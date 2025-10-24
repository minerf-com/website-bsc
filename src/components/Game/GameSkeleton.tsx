import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import styled from 'styled-components';

export const GameSkeleton = () => {
  return (
    <GameContainer>
      <Skeleton height="500px" width="100%" />
    </GameContainer>
  );
}; 

const GameContainer = styled.div`
  position: relative;
  width: 500px;
  height: 500px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;