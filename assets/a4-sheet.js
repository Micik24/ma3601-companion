/* MA 3601 · Single source of truth for the 2-sided handwritten A4 cheat sheet.
   Renders both cheat-sheet.html and the 1-tap full A4 drawer on pipeline pages. */
window.MA3601_A4_HTML = [
  '<section class="cs-section">',
  '  <h2><span class="cs-id">[P1]</span> Modeling, Hazards &amp; Data Plug-Ins</h2>',
  '  <div class="cs-grid">',
  '    <div class="cs-item"><b>[P1.1] ODE.</b> \\({\\vec x}\'=\\mathbf N\\,\\vec v(\\vec x)\\). Closed: \\(e^T\\mathbf N=0^T\\). Conserved \\(w^T\\vec x\\) if \\(w^T\\mathbf N=0^T\\).</div>',
  '    <div class="cs-item"><b>[P1.2] Hazard \\(\\mu(t)\\).</b> \\(P(T\\in[t,t+\\Delta t]\\mid T>t)=\\mu(t)\\Delta t+o(\\Delta t) \\Rightarrow S\'=-\\mu(t)S \\Rightarrow P(T>t)=P(T>0)\\,e^{-\\int_0^t\\mu(s)\\,ds}\\).</div>',
  '    <div class="cs-item"><b>[P1.3] Mean.</b> \\(E[X]=-\\int_{-\\infty}^{\\infty} t\\,S\'(t)\\,dt\\). For \\(T\\ge 0\\): \\(E[T]=\\int_0^\\infty P(T>t)\\,dt\\).</div>',
  '    <div class="cs-item"><b>[P1.4] \\(\\mathrm{Exp}(\\mu)\\) &amp; truncation.</b> \\(E[T]=1/\\mu\\), \\(E[T\\mid T>c]=c+1/\\mu\\). Data missing below \\(c\\): \\(\\hat\\mu=1/(\\bar t_{>c}-c)\\).</div>',
  '    <div class="cs-item"><b>[P1.5] Competing clocks.</b> \\(T_i\\sim\\mathrm{Exp}(\\lambda_i)\\) indep. \\(\\Rightarrow \\min_i T_i\\sim\\mathrm{Exp}(\\sum\\lambda_i)\\); first is \\(k\\) w.p. \\(\\lambda_k/\\sum\\lambda_j\\).</div>',
  '  </div>',
  '</section>',

  '<section class="cs-section">',
  '  <h2><span class="cs-id">[P2]</span> Master Equations &amp; Stationary Distributions</h2>',
  '  <div class="cs-grid">',
  '    <div class="cs-item"><b>[P2.1] \\(N\\) dying at rate \\(\\mu\\).</b> \\(Y_t\\sim\\mathrm{Bin}(N,e^{-\\mu t})\\), \\(p_i\'=(i+1)\\mu p_{i+1}-i\\mu p_i\\). Last death \\(D\\): \\(P(D\\le t)=(1-e^{-\\mu t})^N\\), \\(E[D]=H_N/\\mu\\sim(\\ln N+\\gamma_E)/\\mu\\).</div>',
  '    <div class="cs-item"><b>[P2.2] Master eq.</b> \\(\\dot p=Qp\\): inflow \\(+\\), outflow \\(-\\); columns of \\(Q\\) sum to \\(0\\). Always write the boundary state (e.g. \\(i=0\\)) separately.</div>',
  '    <div class="cs-item"><b>[P2.3] Stationary.</b> \\(Qp^*=0,\\ p_i^*\\ge 0,\\ \\sum p_i^*=1\\). Scaling all rates by \\(c\\) leaves \\(p^*\\) unchanged (equilibrium sees ratios only, not clock speed).</div>',
  '  </div>',
  '</section>',

  '<section class="cs-section is-planned">',
  '  <h2><span class="cs-id">[P3]</span> Fokker–Planck &amp; Mean ODEs</h2>',
  '  <p>Drift \\(A=f_+-f_-\\), diffusion \\(B=f_++f_-\\), \\(u_t=-(Au)_x+\\frac{1}{2N}(Bu)_{xx}\\), mean ODE by parts — added with Pipeline 3.</p>',
  '</section>',

  '<section class="cs-section">',
  '  <h2><span class="cs-id">[P4]</span> Characteristics &amp; PGF Transport PDEs</h2>',
  '  <div class="cs-grid">',
  '    <div class="cs-item"><b>[P4.1] Homogeneous PDE.</b> \\(u_t+f(x)u_x=0,\\ u(x,0)=u_0(x)\\):<br>(1) \\(S\'=f(S),\\ S(0)=x_0\\); (2) solve \\(S(t;x_0)\\); (3) invert \\(S(t;x_0)=x\\) for \\(x_0=g(x,t)\\); (4) \\(u(x,t)=u_0(g(x,t))\\).</div>',
  '    <div class="cs-item"><b>[P4.2] Verify &amp; direction.</b> Chain rule: \\(u_t+fu_x=u_0\'(g)(g_t+fg_x)=0\\). Sign of \\(f(S)\\) = drift direction (e.g. \\(S\'=a\'(S)\\) moves uphill \\(\\Rightarrow\\) attracted).</div>',
  '    <div class="cs-item"><b>[P4.3] Divergence &amp; RHS.</b> \\(u_t+\\partial_x(f(x)u)=0 \\iff u_t+fu_x=-f\'(x)u\\). For \\(u_t+f(x)u_x=h(x)u\\): keep \\(S\'=f(S)\\), solve \\(v\'(\\tau)=h(S(\\tau))v,\\ v(0)=u_0(x_0)\\), then plug \\(x_0=g(x,t)\\).</div>',
  '    <div class="cs-item"><b>[P4.4] PGF basics.</b> \\(f(s,t)=\\sum_{i=0}^\\infty s^i p_i(t)\\). Norm: \\(f(1,t)=1\\). Mean: \\(E[Z_t]=f_s(1,t)\\). Initial \\(Z_0=k \\Rightarrow f(s,0)=s^k\\) (so \\(Z_0=0 \\Rightarrow f(s,0)=1\\)).</div>',
  '    <div class="cs-item"><b>[P4.5] PGF sum dictionary.</b> \\(\\sum_{i\\ge 0} s^i p_i=f\\); \\(\\sum_{i\\ge 1} s^i p_{i-1}=sf\\); \\(\\sum_{i\\ge 0} i s^i p_i=sf_s\\); \\(\\sum_{i\\ge 0} (i+1)s^i p_{i+1}=f_s\\); \\(\\sum_{i\\ge 1} (i-1)s^i p_{i-1}=s^2 f_s\\).</div>',
  '    <div class="cs-item"><b>[P4.6] Stationary PGF &amp; trap.</b> Set \\(f_t=0\\), divide by \\((s-1)\\), solve 1st-order ODE in \\(s\\), fix constant using \\(f^*(1)=1\\) (never \\(f^*(0)=1\\)!). Double-check sign when inverting \\(S(t;x_0)=x\\).</div>',
  '  </div>',
  '</section>',

  '<section class="cs-section is-planned">',
  '  <h2><span class="cs-id">[P5]</span> 1D Maps, Stability &amp; Bifurcations (incl. Ricker)</h2>',
  '  <p>Fixed points, \\(|g\'(x^*)|&lt;1\\), conjugacy, Ricker log-regression — added with Pipeline 5.</p>',
  '</section>',

  '<section class="cs-section is-planned">',
  '  <h2><span class="cs-id">[P6]</span> 2D Planar ODEs, Bendixson–Dulac &amp; \\(\\omega\\)-Limit Sets</h2>',
  '  <p>Trace–det plane, Hartman–Grobman, Dulac multipliers \\(1, 1/x, 1/y, 1/(xy)\\), Poincaré–Bendixson — added with Pipeline 6.</p>',
  '</section>',

  '<section class="cs-section is-planned">',
  '  <h2><span class="cs-id">[S1–S3]</span> Secondary: Coalescent/IBD, Consistency Eq, OU &amp; Predator–Prey</h2>',
  '  <p>Watterson &amp; pairwise \\(\\theta\\), IBD graphs, backward bifurcation consistency eq, Ornstein–Uhlenbeck, Lotka–Volterra &amp; Lyapunov — added after Core 6.</p>',
  '</section>'
].join("\n");
