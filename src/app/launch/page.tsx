'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useDeployFee, useGameCreation } from '@/hooks/useGames';
import { useAuthOnDemand } from '@/hooks/useAuthOnDemand';
import { useAuth } from '@/components/AuthProvider';
import { TopNavBar } from '@/components/TopNavBar';
import { Footer } from '@/components/Footer';
import Button from '@/components/Button';
import styles from './page.module.scss';

export default function LaunchProject() {
  const { user } = useAuth();
  const { requireAuth, getAuthStatus, isConnected, isAuthenticated, address, isAuthenticating } = useAuthOnDemand();
  const deployFee = useDeployFee();
  const { createGame, isCreating, isCreated, error } = useGameCreation();
  // const [isHydrated, setIsHydrated] = useState(false);
  const [formState, setFormState] = useState({
    projectName: '',
    description: '',
    tokenSymbol: '',
    website: '',
    contactEmail: '',
    socialTwitter: '',
    socialDiscord: '',
    projectType: 'mining',
    image: null as File | null,
    imageUrl: '',
    submitted: false
  });

  // useEffect(() => {
  //   setIsHydrated(true);
  // }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB');
      return;
    }

    setFormState(prev => ({
      ...prev,
      image: file,
      imageUrl: URL.createObjectURL(file)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Use the auth on demand hook to check authentication
    const canProceed = await requireAuth();
    if (!canProceed) {
      return;
    }

    try {
      let imageUrl = '';
      
      // Upload image if selected
      if (formState.image) {
        const uploadFormData = new FormData();
        uploadFormData.append('image', formState.image);
        
        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: uploadFormData,
        });
        
        if (!uploadResponse.ok) {
          throw new Error('Failed to upload image');
        }
        
        const uploadResult = await uploadResponse.json();
        imageUrl = uploadResult.imageUrl;
      }

      // Pass the complete form data to save in MongoDB
      await createGame(formState.projectName, formState.tokenSymbol, deployFee, {
        description: formState.description,
        projectType: formState.projectType,
        website: formState.website,
        contactEmail: formState.contactEmail,
        socialTwitter: formState.socialTwitter,
        socialDiscord: formState.socialDiscord,
        image: imageUrl, // Include the uploaded image URL
      });
      setFormState(prev => ({ ...prev, submitted: true }));
    } catch (error) {
      console.error('Failed to create game:', error);
      alert('Failed to create game. Please try again.');
    }
  };

  const authStatus = getAuthStatus();

  if (formState.submitted && isCreated) {
    return (
      <div className={styles.container}>
        <TopNavBar />
        
        <div className={styles.successContainer}>
          <div className={styles.successCard}>
            <h1 className={styles.title}>PROJECT LAUNCHED</h1>
            <div className={styles.pixelDivider}></div>
            
            <div className={styles.successIcon}>
              <img src="/success.svg" alt="Success" />
            </div>
            
            <p className={styles.successMessage}>
              Your mining game has been successfully launched on the blockchain!
              You can now start setting up your mining facilities.
            </p>

            <div className={styles.returnButton}>
              <Button href="/">
                RETURN TO LAUNCHPAD
              </Button>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <TopNavBar />
      <div className={styles.launchContainer}>
        <div className={styles.launchCard}>
          <h1 className={styles.title}>LAUNCH YOUR PROJECT</h1>
          
          <p className={styles.description}>
            Create your own mining game on the blockchain. 
            You'll need to connect your wallet and sign in to deploy your game contract.
          </p>

          {user && user.address && (
            <div className={styles.userInfo}>
              <p>Signed in as: <strong>{user.address}</strong></p>
            </div>
          )}
          
          <form className={styles.launchForm} onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <label htmlFor="projectName">PROJECT NAME *</label>
              <input
                type="text"
                id="projectName"
                name="projectName"
                value={formState.projectName}
                onChange={handleChange}
                required
                className={styles.formInput}
                placeholder="e.g. PIXELMINE"
              />
            </div>
            
            <div className={styles.formGroup}>
              <label htmlFor="description">PROJECT DESCRIPTION *</label>
              <textarea
                id="description"
                name="description"
                value={formState.description}
                onChange={handleChange}
                required
                className={styles.formTextarea}
                placeholder="Describe your project in 2-3 sentences..."
              />
            </div>
            
            <div className={styles.formGroup}>
              <label htmlFor="projectImage">PROJECT IMAGE</label>
              <div className={styles.imageUploadContainer}>
                <input
                  type="file"
                  id="projectImage"
                  name="projectImage"
                  accept="image/*"
                  onChange={handleImageChange}
                  className={styles.imageInput}
                />
                {formState.imageUrl && (
                  <div className={styles.imagePreview}>
                    <img src={formState.imageUrl} alt="Project preview" />
                    {/* <button
                      type="button"
                      onClick={() => setFormState(prev => ({ ...prev, image: null, imageUrl: '' }))}
                      className={styles.removeImage}
                    >
                      Remove
                    </button> */}
                  </div>
                )}
              </div>
              <p className={styles.imageHelpText}>
                Upload a project logo or banner image (max 5MB, JPG, PNG, GIF)
              </p>
            </div>
            
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label htmlFor="tokenSymbol">TOKEN SYMBOL *</label>
                <input
                  type="text"
                  id="tokenSymbol"
                  name="tokenSymbol"
                  value={formState.tokenSymbol}
                  onChange={handleChange}
                  required
                  className={styles.formInput}
                  placeholder="e.g. $PIX"
                />
              </div>
              
              <div className={styles.formGroup}>
                <label htmlFor="projectType">PROJECT TYPE *</label>
                <select
                  id="projectType"
                  name="projectType"
                  value={formState.projectType}
                  onChange={handleChange}
                  required
                  className={styles.formSelect}
                >
                  <option value="mining">Mining Game</option>
                  <option value="staking">Staking Platform</option>
                  <option value="nft">NFT Collection</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            
            <div className={styles.formGroup}>
              <label htmlFor="website">WEBSITE</label>
              <input
                type="url"
                id="website"
                name="website"
                value={formState.website}
                onChange={handleChange}
                className={styles.formInput}
                placeholder="https://your-project.com"
              />
            </div>
            
            <div className={styles.formGroup}>
              <label htmlFor="contactEmail">CONTACT EMAIL *</label>
              <input
                type="email"
                id="contactEmail"
                name="contactEmail"
                value={formState.contactEmail}
                onChange={handleChange}
                required
                className={styles.formInput}
                placeholder="contact@your-project.com"
              />
            </div>
            
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label htmlFor="socialTwitter">TWITTER</label>
                <input
                  type="text"
                  id="socialTwitter"
                  name="socialTwitter"
                  value={formState.socialTwitter}
                  onChange={handleChange}
                  className={styles.formInput}
                  placeholder="@yourproject"
                />
              </div>
              
              <div className={styles.formGroup}>
                <label htmlFor="socialDiscord">DISCORD</label>
                <input
                  type="text"
                  id="socialDiscord"
                  name="socialDiscord"
                  value={formState.socialDiscord}
                  onChange={handleChange}
                  className={styles.formInput}
                  placeholder="discord.gg/yourproject"
                />
              </div>
            </div>
            
            <div className={styles.formRequirements}>
              <h3>REQUIREMENTS</h3>
              <ul>
                <li>Connected wallet with sufficient BERA for gas</li>
                <li>Wallet signature for authentication</li>
                <li>0.1 BNB deployment fee</li>
                <li>Unique project name and token symbol</li>
              </ul>
            </div>
            
            <div className={styles.submitButton}>
              <Button 
                type="submit"
                fullWidth
            >
                {isCreating ? 'LAUNCHING...' : 'LAUNCH PROJECT'}
              </Button>
            </div>
            
            
              <>
                {authStatus.status === 'disconnected' && (
                  <p className={styles.helpText}>
                    Connect your wallet using the button in the top navigation to get started.
                  </p>
                )}
                
                {authStatus.status === 'connected_not_authenticated' && (
                  <p className={styles.helpText}>
                    When you submit the form, you'll be prompted to sign a message to authenticate and launch your project.
                  </p>
                )}
                
                {authStatus.status === 'authenticated' && (
                  <p className={styles.helpText}>
                    ✅ Ready to launch! Fill out the form and click "Launch Project" to deploy your game.
                  </p>
                )}
                
                {isAuthenticating && (
                  <p className={styles.helpText}>
                    🔐 Please check your wallet and sign the message to authenticate...
                  </p>
                )}
              </>
          </form>
        </div>
      </div>

      <Footer />
    </div>
  );
} 