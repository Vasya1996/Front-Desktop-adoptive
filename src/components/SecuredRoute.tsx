import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { getCookie } from '@/utils/cookie'; // Assuming cookie utilities are here
import { TRUST_API, type AuthCheckPayload, type AuthCheckResponse } from '@/api/trustApi'; // Adjusted path as needed
import { toast } from 'react-hot-toast';

interface SecuredRouteProps {
  element: React.ReactElement;
}

export const SecuredRoute: React.FC<SecuredRouteProps> = ({ element }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const navigate = useNavigate();

  const authCheckMutation = useMutation<AuthCheckResponse, Error, AuthCheckPayload>({
    mutationFn: (payload) => TRUST_API.authCheck(payload),
    onSuccess: (data) => {
      // Assuming a successful response means the token is valid
      // You might need to adjust this based on the actual structure of AuthCheckResponse
      // For example, if it has a specific field like `data.isValid` or similar.
      // For now, we'll assume any successful API call means authenticated.
      // Also, `data.auth_token` seems to be the token itself, not a boolean.
      // Let's assume for now that if the call succeeds and returns a token, it's valid.
      console.log('data', data);
      if (data && data.auth_token) { // Or a more specific check from your API response
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
      setIsLoading(false);
    },
    onError: () => {
      setIsAuthenticated(false);
      setIsLoading(false);
    },
  });

  useEffect(() => {
    const token = getCookie('trust_api_token');
    if (token) {
      authCheckMutation.mutate({ token });
    } else {
      setIsAuthenticated(false);
      setIsLoading(false);
    }
  }, []); // Run only once on mount

  useEffect(() => {
    if (!isAuthenticated && !isLoading) {
        toast.error('You are not authorized to access this page');
        navigate('/');
    }
  }, [isAuthenticated, isLoading]);

  return element;
}; 