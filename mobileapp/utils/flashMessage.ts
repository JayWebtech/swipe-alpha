import { showMessage } from 'react-native-flash-message';

export const showFlashMessage = {
  success: (message: string, description?: string) => {
    showMessage({
      message,
      description,
      type: 'success',
      backgroundColor: '#03b782',
      color: '#FFFFFF',
      duration: 3000,
    });
  },

  error: (message: string, description?: string) => {
    showMessage({
      message,
      description,
      type: 'danger',
      backgroundColor: '#ef4444',
      color: '#FFFFFF',
      duration: 4000,
    });
  },

  warning: (message: string, description?: string) => {
    showMessage({
      message,
      description,
      type: 'warning',
      backgroundColor: '#f59e0b',
      color: '#FFFFFF',
      duration: 3500,
    });
  },

  info: (message: string, description?: string) => {
    showMessage({
      message,
      description,
      type: 'info',
      backgroundColor: '#3b82f6',
      color: '#FFFFFF',
      duration: 3000,
    });
  },
};
