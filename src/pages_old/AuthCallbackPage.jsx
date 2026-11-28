import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase.js';

export default function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const { searchParams } = new URL(window.location.href);
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    if (error) {
      console.error('Auth error:', error, errorDescription);
      navigate('/?error=' + encodeURIComponent(errorDescription || error));
      return;
    }

    // Exchange code for session
    supabase.auth.getSession().then(() => {
      navigate('/');
    });
  }, [navigate]);

  return <div className="auth-loading">Completing sign in…</div>;
}