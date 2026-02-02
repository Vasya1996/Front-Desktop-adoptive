import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCookie } from '@/utils/cookie'; // Assuming cookie utilities are here
import { toast } from 'react-hot-toast';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';

interface SecuredRouteProps {
  element: React.ReactElement;
}

export const SecuredRoute: React.FC<SecuredRouteProps> = ({ element }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const navigate = useNavigate();


  useEffect(() => {
    const token = getCookie('trust_api_token');
    if (token) {
      setIsAuthenticated(true);
      setIsLoading(false);
    } else {
      setIsAuthenticated(false);
      setIsLoading(false);
    }
  }, []); // Run only once on mount

  useEffect(() => {
    if (!isAuthenticated && !isLoading) {
        toast.error(
            <ToastNotification title="You are not authorized to access this page" />,
            { style: getToastStyle(), icon: <></> }
        );
        navigate('/');
    }
  }, [isAuthenticated, isLoading]);

  return element;
}; 