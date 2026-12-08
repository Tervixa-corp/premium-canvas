import React from 'react';

export const Arrow=()=> <span aria-hidden="true">↗</span>;
// Class names stay compatible with the dashboard components (button, notice, loading).
export function Button({children,to,secondary=false,...props}){return to?<a className={'button '+(secondary?'secondary':'')} href={'#'+to}>{children}<Arrow/></a>:<button className={'button '+(secondary?'secondary':'')} {...props}>{children}</button>;}
export function Notice({children,error=false,warning=false}){return children?<div role={error?'alert':'status'} className={'notice '+(error?'error':warning?'warning':'')}>{children}</div>:null;}
export function Loading({admin=false}){return <div className="loading cv-loading" role="status"><span className="spinner"/>{admin?'Opening the studio…':'Opening Canvas…'}</div>;}
