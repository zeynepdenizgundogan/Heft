import { useState } from 'react';

import { useData, type Session } from '@/data';
import { strings } from '@/shared/strings';

import { explain, type Problem } from '../model/explain';

/** The log-in page, which can turn into the sign-up page. */
export function useAccountForm(onEnter: (session: Session, stay: boolean) => Promise<void>) {
  const { account } = useData();
  const [isNew, setIsNew] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [stay, setStay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const submit = async () => {
    if (busy) return;
    if (email.trim() === '' || password === '') {
      setProblem({ field: 'password', text: strings.account.problems.empty });
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const enter = isNew ? account.signUp : account.logIn;
      await onEnter(await enter({ email, password, stay }), stay);
    } catch (error) {
      setProblem(explain(error, isNew));
      setBusy(false);
    }
  };
  const switchPage = () => {
    setIsNew(!isNew);
    setPassword('');
    setProblem(null);
  };

  return {
    isNew,
    email,
    setEmail,
    password,
    setPassword,
    stay,
    setStay,
    busy,
    problem,
    submit,
    switchPage,
  };
}
