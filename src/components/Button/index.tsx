import Link from 'next/link';
import React from 'react';

import styles from './Button.module.scss';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  href?: string;
  secondary?: boolean;
  fullWidth?: boolean;
  cancel?: boolean;
  disabled?: boolean;
  small?: boolean;
}

const Button = ({ children, href, onClick, secondary = false, fullWidth = false, cancel = false, disabled = false, small = false, ...props }: ButtonProps) => {
  return (
    <div className={`${styles.button} ${secondary ? styles.secondary : ''} ${fullWidth ? styles.fullWidth : ''} ${cancel ? styles.cancel : ''} ${disabled ? styles.disabled : ''} ${small ? styles.small : ''} ${props.className}`}> 
        {
            href ? (
                <Link href={href}>
                    <button {...props} disabled={disabled}>
                        {children}
                    </button>
                </Link>
            ) : (
                <button onClick={onClick} {...props} disabled={disabled}>
                    {children}
                </button>
            )
        }
    </div>
  );
};

export default Button;