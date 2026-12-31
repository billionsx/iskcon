def tamala_(low=21.):      # ветви, что висят перед стволом ниже кроны, убраны вместе со всем, что на них держится
    global limb; L0=limb; T0=[]; limb=lambda G,P,r,*a,**k: T0.append((P,r,a,k)); G,big,TP,TD,T=tamala(True); limb=L0; bad=lambda P:((P[:,1]<-1.)&(np.abs(P[:,0])<10)&(P[:,2]<low)).any() or P[:,2].min()<17.; kp=[T0[0]]; rest=[t for t in T0[1:] if not bad(t[0])]
    for _ in range(14):
        K=np.concatenate([k[0] for k in kp]); from scipy.spatial import cKDTree; tr=cKDTree(K); add=[t for t in rest if tr.query(t[0][0])[0]<.6]
        if not add: break
        ids={id(t) for t in add}; kp+=add; rest=[t for t in rest if id(t) not in ids]
    print('ветвей',len(kp),'из',len(T0)); [L0(G,P,r,*a,**k) for P,r,a,k in kp]; tr=cKDTree(np.concatenate([k[0] for k in kp[1:]])); m=tr.query(TP)[0]<.9; keep=[any(p is k[0] for k in kp) for p,_ in big]; return G,[b for b,q in zip(big,keep) if q],TP[m],TD[m],T
