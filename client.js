// Client half of the sidebar-quote bundle.
//
// Two heads:
//   * shell.overlay (root)                 — watches DOM selections in the
//                                            document preview's `.textLayer`,
//                                            anchors a "quote & ask" button
//                                            inside that layer, and opens an
//                                            inline ask card next to it.
//   * conversation.composer.dock (session) — owns `inputActions`: it writes the
//                                            quote + question into the draft and
//                                            submits the message.
//
// The ask card is portaled to document.body on purpose: in the right sidebar's
// fullscreen presentation the panel covers the frame, so only a body-level
// overlay (or the document's own text layer) stays visible.
window.__ModuleLoader__.load({
  id: 'dsh-sidebar-quote',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    let ReactDOM = null;
    try {
      ReactDOM = require('react-dom');
    } catch (error) {
      console.error('[sidebar-quote] react-dom unavailable', error);
    }
    const createPortal = ReactDOM && typeof ReactDOM.createPortal === 'function'
      ? ReactDOM.createPortal
      : null;

    // Circular chibi-whale avatar (picked from the user's reference sheet).
    const AVATAR_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAMAAAD04JH5AAABgFBMVEWWbW/a4eQZIimh1+sWEyBjWGTQnJ9mrMsdZmxokqIQFmZZjK1wnK5VLzOHts4ZHClSa3Z/f/+qlKRLY2sdJ0fbxbsA//99sMSieIlYoqM0TWk5d5xxx92ngn5dZ5lObIkcHy3TrseYl5k2UXTIx8YtMUiop6wAAP8cLk0sSm6qqqpTNkaq//9VVarAwL6JvMwAAACj5f5Td6j6+PYxR3RKZ5X759prh646VojMxtTt6OlYhLAoOmkxN1JEWor32M2Tlqyu8v6MuNVqlba5t8eqprdUdJlOVnRGRFlwd5JkfKY0TIImJjgmKUWZ1+12pcgWGS1LbKLa1+P////IvM5wmsP1xbqUyOQ4U3qFqc2Ii6hJSWjwuK/W1Nrwy8eRxto7QVoYKVCKhpVtZXdnaol+f345ZJLTtq9///+mm67PqKhsWW2KeI4cITfMl5VsmKocMlqCt8uyq8GMxduysryxlpOWvOGviIiKaG92pbhHO1IdN2NzhJp1o7pXeoeNpbZSp5bKAAAAgHRSTlP//CD8+v7//htrEPOS/8tSSwL4NO7/Aan/D2f////qp5f/bJyyr5MBVuQD/wMDo5IA/v7+/v7+/v7+/v7+/v////7+/v7//v7+///+/v77/v7//gH//v/3/v7//v/+//3+//7//wL//wL+//////93/7T/1/7/////lP///v1P/2ZM0tEAABu2SURBVHjatXuJQxpZtn65oEkb0z3ppKf37pl+b5b3fotS91J7UVAURQmyBQRBRcBou8YYjUZN519/36kqEBCS9LzpO9OJRqzz3e+s99xTwtLvXi9+/T/Px/378+ffvPj9TxN+38e/+jWUPf3lNw8fvnz58iHWy99+++Kz6RDFry/+OAAvnvvSp794+f9fPX5XSLaWE4llWvl8vvb61Z9f/vYgAPHiDwHg7336t4evasv5gkQrzbX55QACFr7I1x6/ffiZ/+Gv/s0AXvjSH759nYcgOy2tr68XqrYU5Xy+jyBAka+9evngd9AgfLL4396+9mXMpHlUWkinOddsydZke3lkJZZrrx5+MgTh08RPv3ycD5/PmZScIcUX0lySNFu2E8v3MORfvyUaXvwbAHwF8Z+9fN1/tMSSid5ObVPSNK2eXx638m+//BQWPgbgV+z+UW3gsayVmAm/nknYsqRJ4ygIPvsILDz/XwEg/I9eD3JbsPvy6VtoISrzROgFY1h48DE9CB/Z/sPXw49s5ZdDADPLM/PvbllUlkEKfrC+nmzdV0bt5UdI+ACAr4j9e4/07S9JQahlnacqO/Ku3Gy8m3lvVZTKufUuf4+Ix19+kAThQ/SPbj+g9b31/vz8vZ3sqKJYthiX3bJ1a4n+2rTe34Oc/yAJEwHgV96OMe/8O0tRSZTSUfCn6jCe9TYVpSyKPQjJe7/06sFkBMJE+Q8ej9u+pPQkKf5XDtvVnbJyvin2Vyd/zyJbv01Uw0QGHtbGmHX+Vu3LUVIBAJmBAKd8B8Cyl5PryWFjyD+ahGAsAPjOy3HRJbGu3MlRHPrGYqwzpVT2iYGyj05NNW4ryrn1fvh3H00v/d9PBQCoj+5LryVbtduAaZX2q5zRtj3mbpYVJQUw5cqUD6yi+J9SpKE9JF5Nk1t/CgAyv3t7b9lWyro9CwBsViCaxKYcV9+xGk4qlVI2FV9+2ak4AUWq1RpSw+PpcVoQxvA//ere9t9ZRG9ZCREojpOyuk3DaJ/qxmn7aVtnTGddRxWnnDMnNWiOA+v1l2M4EMbo/8+j5pcovA/2lKqQ4hXPdU1eb5/CAJmcZbrMo1gc3+3spxSn7xGqPULjg6VvPkEF9/hfTlp9y6+kLLcuFQpVSYqaLJuFfJb15ftL1l2rQmQF3pIaiQnQwoOPAHg+xv5mbvuWX0m5zE5WfWElLmdlE9vmUa2PIMp1NyWqlZSPYPN94h6Crz4IYJz8hN1XqtpBNVIt0Y5RCCARynI2G0VxeMdBNGoaXiWIUqJyO/qsP39YBb8uPRzj/42Q/ik14iYLUV98lNRPepdL0ayOVR+AwJjjE1BWjqT3I1p4NGKIQwD+tPSgNiYABBawqewzqSbxUNdYN2aU0HAGO8S6Y0HjhqWqKixWUdX3wxEp/3AYgTCUf6fHxf9lOzBra7tQ09LBFiGPDfDOOVi4kQdI0HeUs33Ft4TzYUOoPcBGxwP4dYwDAHLrVsFSGyz5pkfxKsRDKlapVKIvSCd6mw2qwUWYCixhJD8+nn7+1VgAvy79dt8A8rbVgfenyh2WTPae3daJ/CwP/B+GQG4ACG39zh20ulsJM4cqjZrB83EAXixNvx7jgZtkfqlUo95Kaj35zNc85z7n4GA3JJ/fsDsEEgqVcoDhPDmcGr8YMANhgIAxGchP/+pZxWLJmhTGmrYvDiBAQImUEC3tcl+wFtUHEdS7SgBglILBeCR8UAFhCCyfQb4dPLYUyDflaMnE7n0AvjOE9Mh3CGzWCTK0aNUmKqEH4MHz6df3KxAp+P0ys2vr1eDJeiBBJu6jYxYLsVRBmMTCxOgM62A5f5eWhA+EwF4EEHd4LZm0wxijBX4HANGxK7SH6voKPsAqPgdW615AfD4MYKwFJt4HZuywWvJNUvIjjB796JJDAJQx5MhUSikrzREGBuxQ+AABYQQqN9dBQJCBWFr7KABOFkkHeJzeo8wqp1IVoz66t1c9CoSwCPisNg6AMoWC0yMFJGvrtKHQxMawXwpTokYUFKpJaiBQiHJTDkqE1XejFPwWUiCEBLwcF4OTFtVdiEBJqCAJTnuhjo/beACgoCEw2UnqYFADI1r3KCCntu+dFUIKhJCAcWegmYR05ig76RkCAATVrClVJwIIVK8hXSJAFADADj7JqIAUXXuCFQgfIGA56SkVBwSs+wwkS9koPd73geqILUiabEY1aD4Ja+UyqgYp1AzzyBGs7cT4yiA0wscTNFAhAgpJ8gIiwK6B22g0i43aUWlQ/huNs2i1uh5Yq2wW7L5JNhVlU3Wejp7YkBVfhADGBkEsHINUxMCk/aYarSIVsej6G98YWVSqtQrrQXJAcVgoJN9U0/jXdTtZKKxTotB68EolOEKlbDXTo3EuCIeCr4FxaXi5hTCkenymalcR9AtVU5ZgCUgJeLw9M7O+PpNcBwpQkvT3jRhYlexePOyriE7PyibnbGZEB697KphggstJR1QVd70WPMrGQ8m43/jRsDpTK4CO5JsWAcBXbwpIA9H+vvldaVDizFEsgxvjPVEgAh6ON8F9VbHcWiHdfyb8Klr1E061NlPwwxNZaBQxx65qjI1JCfSLda+cYlmdTyXT2qCAt6QDYaIGllsdBKF+FRitywMZz64VqgUAaL2BFgJz1NhgmJbvsiIFIwBgzN6d/26wr/k6UMFn49KAvzxFcftl0N2eSnpd06oUbWESdp92rf7U7GsgOpg0ZJ3z06zc3v3++4XBcOCHAmGiDywn3nmOW6vyUa3ypywU1DO5EMAhG3DNgSKZn373/QJj9fn5eW0oHpEfCBOjEHpwrqfV+tvoA5BX6+MyksYuD2VppUcBu6uNQNn8/ALbndcK2qAlIiMFbvhqfKMxwXbcQpL3Fd/f21VzPICvT4wVqQdAHtABu5mf39W03e/mvxtyhRmUZgJO4zPjGZhhJutr4I5Ss3nC7gmnjbO5jStXCjngfEAHcnth/rtd7TuoYCEx4ojCN0tfjDeB5STUVouGpU//eStMmGtyX4z/3wo2vSLRn+zQbeo8veKzwE3dvNMBjGB+90aDEXw3JOLl0nNhsgnYTE+/KfGSX/yZAEAQVnhzbuMQbXISC7nBousLznY875CZpslXVqJpk7E7i7ypz2usfUNqGE1IwqQoABtk+nrBP/qENggAack97HhNlgaAKAkm2SEAdy4mrgmu5KEMWYHXsCEjwGmyfVrfHWpZJB77RjjJBiPMRRQKCIBRUxJekTgOha7LQAEP5Pp3N4SCdzdisdiGAPVI6fQKzw4AkNv1U8Zu2rcjomrTADApDC3XdQkmEBbfBIAaAczd34ydNCGbe9IQAPPrtVhMjZF+PMIjA2UPwG7b0LMyK0YS+dHyHABqEwAYDHmmV/yzbJSvcJMfzsXF2BoZAed9AFyypJXmXFyNEQeH3AOCIQClUz3L+S5bbd3LR8LSlxOcYPlUkwqlUmgDTOa4JpKal2sk5GtTkrwdX3ijITV2JMsDtFiwNrp8Z2fFM5k5YIUG56bM62xExksAmBCIl1usYFZ5KfC+tG7CwSQzlLLnQrCJ/4K1s9Lw+NUW+oT+T7cE14QlMjeMCTAjdsoJQYm7w1bwcDKARESK1quc9wGYnpRunsSDXV55DctFi9KyfADe7Yp7GYtv7K3FY6IYj1+6Tc7rALASVAQ+AHMXB0rOE6MMjA8DiaSbRAVyB0AGAPa1r4CYKq65DWuHQb6/PIoAW2tzazHlQvghE4mpG1dN0+wBgCVnT2V0E0wUVXywNEMgECZUI8sMJQ6X+gAQYDz3cCMGkuNbG3vxzo7lgYIeAAkEHMSVbi63ejxbzEW2toRDox7G5RKEEwATT5Or7gACpKMJAHAbVSUz7jVBVijCNQ9i8Yv4GniObxx0G42j7koAAEbQhW4uF2dzhrFaLM7O5nLdtcumFCAooZuHno5p+k2dwgAHEwEkWiwJK+oDWAEA3jyJic9ytDLCs9izruWddEMl7LgHYuxicTHXNhhbzRmzs7NCbM4dBsADAOkCd3sXGpMZYFVN9gFk/Sy8Irkmu4rHurPFYs5YnZ1dFGJ73oqzcRgg8DoxMR65Mm5TO6z0o9HZz+VmhQ3XCgDgIaYOPw7kp6Oo4MM++gQAM4kIYIKBNDKM7BMgucbXl5ncbHE2Vyy2t43FxR9EZ8eL7XU9Xweo4C8ujlxRfK+bP+rGlJJZXBQOGyEAdJP1VWaWAvlIKBILKqMJABK2m0T3tcR4Fb8bMnC1EVucnS12mjzlsZJ5HdkT93YssWNGbomCuBhXmKuWPf2fOmtbaiWyuJjpEoA0mtryLuuSEkj+CmU1qR4hEnwAL+/tf317fYWnAwDZbMAAv4pfwrYqloEe+E3pR72rgPW44x45Fx5WJ6Yqxg0L1qmnli8XI90Ghek0iiOoc+5IRzDjlLypXJE0IsEHMBqIEi1jHaU4LulZvYCIXvIBeN0N2Hhqalsvlz0SoivwSPRvY6Ia33OcPXxtZDn9BG0UT1T3hSPPIgDQwCkYeDL35FBnupn2EYCXaj1JR4NRADMk30Y+T1NJsU4lNWlA8jLC4uLlVIV2iesRVjfORT8kUWCiPgqAMG2+zurs+4LsieLlSccjG+CoZZ7ihDr3ZP9g/+hJw60HziBH6dKbQvFwRZZIGlWbKg804nRjHV1JOQSwuBjBMXcb5qzXGV9g78XY8BJ54XtUUXartgub3IsjUlDO5Ojhcrn5l4O/VCp/qWwpztGOiRuXhkmHRQrFQ80Z1GFVlBreCixHPzy0pbqRLREAix8JAu5MmVwt6HV9Ic+tewDOk8n8zMxMq4WWiBp75voa4HiQsSvvbCmVYG1NbQHJ4x23FabjoYIkXcd9ANSUZs3m1wdXUlVGlcep9PF2NgQ0zXZwvEmjzq9V7zGgois9hTWDG6b4WuxiBwA8BFCdrYKB/QPsXsH/9/f3nxz96Erh2Wi4JEvW10k/Jms2/jI3N/c1f8OOmmh9UN5vbu0doO0r1eZbrZl8ckbtCY73EaRsApCUVGVuLdAAwi9quDZnN4bhHnk7jf0j9zadtpNBLKSS7PnSnwcrcQmm5+40KkTT3Jyb3P36CN4jkQ4uxDh6LUqhNQMpLSkgAP8Uv+MA7uBcCAdrGxvxJ0QAgim7kZnBb3A2RVX63r61MXyUSNy1CEbK8lvDe3IWqAl0TR1JWrPZNmUq+qQu8uCWuJkuEM3WZm//d/LxdXyN1sba2hYRgBwKl5HJNwGAyW17KpEY7hYu4WAy6IeJZMT98ajR8M4qTuPsqMkKbYarGeab4X5sbWMupnSPLpyDrdh9AJC/Bem04ggCDc9okny6X8gGIEb7legQCC+G74kSido7jAfZfMezXQiXgL/NfAQNdy0ePH9tKz648SEAvvw1yPdMgwIGw9m0jbs1+lJmIxcHD5f+iw6nj4frtESopKkFnS4F9SC8elLjtovnbxHBhGASAPpf191xjzKoIWS62gENqMnpT86HjwWfLb0QJjZIkJMZAUf85GRB5orleRvhDkcp8CNivGcDa3sHlwdzGRMGjdKcp+lylSjIlvjQ8fyxfzwff1fou0SWEOhtPQ38LnmH6Z4EANZCAGLgjKJ6EVJAVoCfAqBwDflUmXONFLGLTWRREs6MNImESY1q3FbgAibr2y/CKeh0IwcHexsbPRUAgBq/iKkE4dnFhdpDAFehPzcWUZbKdDaRfQBRYjGrRbXEcJvM75S+GlsW+wBAwTV1h3BJbS5uxLYCivsa2JtDhbi1txcX+2bgr1hcyCEI+cdD2SYVaL41o8Yq9BG8nkaDSpjYKZYem/AeM5vZu0IoRHg0jSvRp9jfYRj/RZLZ00QfQSx+lYPRIIJFtVIdAKhxCSrTDMGpN9YQdIsFui0Zd2FbrVYhX47qgrgVKZEpcbZ4IPa3+KElbgmGwTwOC9A0frMQAODZ9ntJlux0bxTrYdgnXBozsrCcXEEXgJoCuhCL/WCiJOJpV7/e83f8EfHq3H8bSEC8TvI1xD+oQPbbdZEpyZQKUhiHSQNhr/ieHySjXfgR2m5cv4Kmm1E/szN2fRkTYx8Rv3d1zRCEIB+jdhr6lzbZEllD9rSVKJj2u6AifdtvVt9vVda4JMTUtcO0JOuHUOxhCcGRmh6yETkY0Pg96WLMF4/8U0c7FQi06ClbwKxHcL64SSPSpqs2BcTwxiK8sBiORbW0vfx+jgQjhmTiqipwTZJs0IHRuevIRVwU7/OATKk+u4xkXF6vm6xtSjTwCQ2syhq6A+GYySk1CDRby9Odzd2FBeYG8kPyk5SVyKYjTL5+hgKPEQDbrusm+WVEeLIWC+6lQQYmBfyicO+Hw0yTygkw0OYFfFxbwGWunqaSIDziyXQ8T0hROzTBu0urt4Pya9QkZAIKzWcZWX8iigermmZXq4UkJRREWL3ZPBQunb2teOB6WweXV9dNjNaYfjmDw3irsGAvoC+I6KNRODfDLp9OsXiG89broYvLPw30SfIcg8OJtK65F0BwcM06oNaQbQ0AWus6Gh/blsdkFJbNZvM6EhGEH1A8nQjUHKMeHXOtSL3WsqvzC/OabBABNOkTdjr8ewtUnumHg7dmQxeX3E7kE++o0dqE04kX/32Fyj9zE60u4Gam5TJTx/CY06UBCg5ZcycnJwdAIOw7dP40GS66eLKWT6KfPy+3WdpPp7oe3jVqJjoUiWT9n9N/H7q0urMCm2N2ORk0GTPPxJh6caDG1S6YLNDlVVo30P1PVZQuk112pBwJJ3NzByeCgHmRLqVtXDLgZqVVa83jFgcnMSQk+ud2r3GryejW5uv/6I113V1evw0VEMXZqB60l+ABYhBdLyLowtrJZEFqd9QUIUi5OzsZDLHtC1/PCUf7NM/mdJ0uJng66ULBxqgTLk536zA/H8ANu2vrg+Kn/XEioT8/EcTjd1xKJHkhvGi43ttCrtk6+SEuIiwxTFDZDPNiFSCwzsqZDA2XgIT9Mm5YlXInh8HC1JlbhQPY8xoVIjTp5QNgNyEFJQwiv0t+3p9gEO5GmPyUlI5qLV4Iruh1A7H/4mTt8pJizFyTsUJB4+R8FefMUvZnV5nrOUfWfqNjuc1tL1PEqEXKS1cXbPudxk7hjqgoKCyRFQQUaCVKD7/cH2BY+vtzur3Mc8nk4a0o0yOIeeKecBIUHhGcO+fTru/+lcbZlDtLxrVqdDvNYwP1X7tYtDBmx+GxC9gmPEVmdYSNQAeoqzR/AAs/T/tZYHSGxHfFPEIeXQf5d1DsEIcOhMEf4vE9nH4FZPUCN4KZCkep5IqsXq8zA0N9jCKAkSseKcq5F00jAso76rbsr9AK6diMhewS1b4dmCQaGuN5hOaUBP0j7kMBWeMitneAnpggCOgPipc45heM2S5FPjUlKsWijgPsats1kXvhgcXcMU7FT9KcZgx0RTHMOgG4o4ByIwXnn5bGzxFBCa/yxD+udijzZTPxqVgcXn55ckJG0EF+SReLRhnHO8wMWrO5UwQeZjxtG9QAY0XD6OKWmsvowuzuiE8ME7N2NO0m8+Bkwkm8XagPKGB4kurF0pcI4SuU+GSqiJEFVNQWwsHcHgBMdbnGId+fFsSwWgTdMIq7x55XpO4LK2YMGEjKpLAvd53c8R0AGREcTNAsfsH+duIoF5TwBS5HkcZM//NMUOcONoSTrRM0SMVn11GjaBQ7ZAEpTMdEjNwqsl7RUCrGU6MOE2gSgE1OJeRuBv00ZKAAAS6QyB8ZANjzP00eZiNf/AkdSlvyi2FZvr5ACID6/RLo6vA4Z2R8APB2UYXxFYtPDcyMKa7eLrapf5ehn1EJzFfRMj2m0ExmwP3hvzoASIVHI0PW9wYa/9Ou4p7aN15CoIbFR3wu4mCLmVwknKredDbVznGds84tchM00VVSHRghBvi8XZQhuZxRZFHTR4A2TZq0AAUsjI5UCqMT9dMLiKH+tCotQ/BLsPjG3JWTymW2t41jsoHUpriJv7uwPQPtEIucwCNgKgbPVJXvamljFWjr1J8lADydJAC29mB0tFe4P9T7YwFWawM5fpVFroS9jYPLo46qpnKz25lMDjSnGmWSJUb0Ot/GhMi5ATPbVn0Am2eKWPZktLeNjAsEONSgIE3LM+j4adrwLOHYqdovwUFUt99hbJ/vyobjRK6OOjSpC8eGD2xvF2fPN50AgOi4sDtlqmyw7Q7NHIEN5YxmVnLF9qphNLurQUMMbtGaxxDYt58y1ouI+E952a9tdrnhToVj62q5WzSOgSAzuy9iUtEHoCrnjuidqw0nGCKlgZ0UlBOZhXgjY0Qy5KCUhnbn80weI3/cXDGK5IVlbJ8AHBvKVDDQpnrF1dVVmHomV5mynACA6IibiBWbqnruf+gcEWJK7RiQn9kGgEzX4P7cWRRljv6Ppa8+bbj916UXC8G8Jrr/h8G7Cym3iAdCCavXOZQB+8EbBVOKSCO/m5v+XxSflIYi5iD/GlQBgGuEQ0f8HW6q//Sp4/2IlL/QdRXPNbFn1+t0DXoofADd+lXcBuxbUz7p5XMREDbLm6I/vqpYSgWzY8fHRuaa5BtNnG2iwfjZj9+M4X/iCw4vCAESsrG9ihyHBSpy29sZo4jvoIii5zgWpunLmPVSPWezrDp4u0B19qdSXgefyJD41VWjmQuGkKPRn4YSwCe95PItjxouhELzq/Q4aJUAGMe4MlmtOFanYe07HQTFSvmsgr1jiBZXaQ0rV6TPZ4zcMQyR+SPYWvSXpbH8f/g1n89+NCJkyjkwGi7sfRXiEf8Versg5VjWfnhxhQ7hORWLUxl8xAB1OfyVM6KUgNLfLk3Y/4cAAPHPboZ438afvklh98VjyJ816LWau9dNepPn/qsWGR8jbOf4OOca3JY00P/8X3nRCWXj508zpM5tf/vb2BUgHBddz+pYqU3xHgDEBbxzMQsdzJKejOvMLNoB3/6LLzoFL3v8DEvG9n0IBp5azOWccvmsAfKBQVWH9p/C7dHZmQUIx6vH5LVGLoLt33un4He97Pb5fwJCDwAUW+yoFdS+mBQtO6R4h14wIWtAQY4vrRTCRgQcHBMFxtPPJ1rfJ77u9zyEsL3dhF8BwKyCeGMpCr1HQZmvjKFPTB06wbeKs4/pwc0ifXLVF//B7X/qK58EodmkZ8IAoXu8xVGuBG9c+GFS9d9nULF5FRTAFGbJd2c/X5ps/L8HwGcBBCIA8mc7Km23XAneaoIZhP0B0Y/ZVCyJKrz1508S/4kMEIvTP8/CAIq5DvRMzZBKz/4gX1EpNQWIFKei7s/64l/8G1/79bfy+c+zRWQ95ZykKQMOgDuQu++cJ3/7YunTdv/7XnwOMPztP5T9Tf+lp4HX29Tb3jtosalA+h/07vnfgze///q3qU11AMB7JBsvpT559Le/Pui/qvoHvfy+1H/3/a9Y/+8/aP30yy/ffvuPz3tvvz//Q9++p+29mCjj+X/9/vf//wd3Uz+VMxgbgAAAAABJRU5ErkJggg==';

    const askListeners = new Set();
    const MAX_QUOTE_CHARS = 8000;
    // Last optimizer result per Session, so an accidental click can be undone
    // even after the composer remounts.
    const undoBySession = new Map();

    const SURFACE = 'var(--sbq-surface, var(--dsw-alias-bg-overlay))';
    const BORDER = 'var(--dsw-alias-border-l2)';
    const LABEL = 'var(--dsw-alias-label-primary)';
    const LABEL_2 = 'var(--dsw-alias-label-secondary)';
    const BRAND = 'var(--dsw-alias-brand-primary)';
    const BG_BASE = 'var(--sbq-inset, var(--dsw-alias-bg-base))';

    function emitAsk(payload) {
      let handled = false;
      for (const listener of Array.from(askListeners)) {
        try {
          if (listener(payload) !== false) handled = true;
        } catch (error) {
          console.error('[sidebar-quote] ask listener failed', error);
        }
      }
      return handled;
    }

    // ----------------------------------------------------------------
    // Preferences
    // ----------------------------------------------------------------

    // The settings page is root-scoped: it has no session, so it cannot use the
    // session command channel. Preferences live in the page itself, which also
    // means they apply to every session in this window without a host round trip.
    const SETTINGS_KEY = 'sidebar-quote:settings';
    const SETTINGS_EVENT = 'sidebar-quote:settings-changed';
    const DEFAULT_SETTINGS = { shortcut: true, clarify: 'ask', tintHostQuote: true };

    function normalizeSettings(raw) {
      const input = raw && typeof raw === 'object' ? raw : {};
      return {
        shortcut: input.shortcut !== false,
        tintHostQuote: input.tintHostQuote !== false,
        clarify: input.clarify === 'proceed' ? 'proceed' : 'ask',
      };
    }

    function readSettings() {
      try {
        if (typeof localStorage === 'undefined' || !localStorage) return { ...DEFAULT_SETTINGS };
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        return normalizeSettings(JSON.parse(raw));
      } catch {
        // A corrupted entry must not break the button: fall back to defaults.
        return { ...DEFAULT_SETTINGS };
      }
    }

    function saveSettings(next) {
      const value = normalizeSettings(next);
      try {
        if (typeof localStorage !== 'undefined' && localStorage) {
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
        }
      } catch {
        // Private mode may refuse writes; the in-memory copy still applies.
      }
      try {
        if (typeof window !== 'undefined' && window && typeof window.dispatchEvent === 'function'
          && typeof CustomEvent === 'function') {
          window.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
        }
      } catch {
        // No event bus: the next mount picks the value up from storage.
      }
      return value;
    }

    // The host keeps progress for one run under this id; the panel polls it
    // while the two model rounds are in flight.
    function newRunId() {
      return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    }

    // ----------------------------------------------------------------
    // Quotes this session has put into the composer
    // ----------------------------------------------------------------

    // The composer keeps the quoted text, but not where it came from: once the
    // chip is in the draft the source line is gone. This log remembers the
    // source so the list can walk back to the passage in the open preview.
    const quotedBySession = new Map();
    const quoteWatchers = new Set();

    function quotesFor(sessionId) {
      const list = quotedBySession.get(sessionId);
      return Array.isArray(list) ? list : [];
    }

    function rememberQuote(sessionId, entry) {
      if (!sessionId || !entry || !entry.text) return;
      const list = quotesFor(sessionId).slice();
      list.push({
        text: String(entry.text).slice(0, 8000),
        source: String(entry.source || ''),
        crop: Boolean(entry.crop),
        at: Date.now(),
      });
      quotedBySession.set(sessionId, list.slice(-40));
      for (const watcher of Array.from(quoteWatchers)) {
        try {
          watcher(quotesFor(sessionId));
        } catch {
          // A broken watcher must not stop the composer from receiving a quote.
        }
      }
    }

    function escapeForPattern(text) {
      return String(text).replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    }

    // A quoted passage comes from text that had line breaks in the preview; the
    // stored copy keeps them as spaces or as markdown prefixes. Matching word by
    // word with flexible whitespace is far more forgiving than comparing raw
    // strings, and it cannot match across unrelated text.
    function flexiblePattern(needle) {
      const words = String(needle || '').split(/\s+/u).map((word) => word.trim()).filter(Boolean);
      if (words.length === 0) return null;
      return new RegExp(words.map(escapeForPattern).join('\\s+'), 'u');
    }

    // Map an index/length in the concatenated text back onto text nodes, which
    // is what a Range needs. Pure so it can be tested without a DOM.
    function locateInNodes(nodes, index, length) {
      let startNode = null;
      let startOffset = 0;
      let endNode = null;
      let endOffset = 0;
      for (const entry of nodes) {
        const nodeLength = String(entry.text || '').length;
        const nodeEnd = entry.start + nodeLength;
        if (!startNode && index >= entry.start && index < nodeEnd) {
          startNode = entry.node;
          startOffset = index - entry.start;
        }
        const tail = index + length;
        if (!endNode && tail > entry.start && tail <= nodeEnd) {
          endNode = entry.node;
          endOffset = tail - entry.start;
        }
      }
      if (!startNode || !endNode) return null;
      return { startNode, startOffset, endNode, endOffset };
    }

    // Walk back to the quoted passage in whichever document preview is open.
    function jumpToQuote(text) {
      try {
        if (typeof document === 'undefined' || !document.querySelectorAll) return false;
        const pattern = flexiblePattern(String(text || '').slice(0, 400));
        if (!pattern) return false;
        const roots = Array.from(document.querySelectorAll('[data-textpreview-content]'));
        for (const root of roots) {
          const nodes = [];
          let whole = '';
          const walker = typeof document.createTreeWalker === 'function'
            ? document.createTreeWalker(root, 4, null)
            : null;
          if (!walker) continue;
          let node = walker.nextNode();
          while (node) {
            const value = node.nodeValue || '';
            nodes.push({ node, start: whole.length, text: value });
            whole += value;
            node = walker.nextNode();
          }
          const match = pattern.exec(whole);
          if (!match) continue;
          const spot = locateInNodes(nodes, match.index, match[0].length);
          if (!spot) continue;
          const range = document.createRange();
          range.setStart(spot.startNode, spot.startOffset);
          range.setEnd(spot.endNode, spot.endOffset);
          const selection = window.getSelection && window.getSelection();
          if (selection) {
            selection.removeAllRanges();
            selection.addRange(range);
          }
          const rect = range.getBoundingClientRect ? range.getBoundingClientRect() : null;
          const scroller = root.closest ? root.closest('[data-textpreview-body]') : null;
          if (scroller && typeof scroller.scrollTop === 'number' && rect) {
            scroller.scrollTop += rect.top - scroller.getBoundingClientRect().top - scroller.clientHeight / 2;
          }
          return true;
        }
        return false;
      } catch (error) {
        console.error('[sidebar-quote] jump to quote failed', error);
        return false;
      }
    }

    // Polling is a nicety, so a host page without timers (or a test sandbox)
    // must degrade to "no progress", never to a crash on click.

    // Phase names arrive from the host. An unrecognised phase still renders
    // (as the generic wording) so a newer host never blanks the panel.
    // The chat transcript's quote button is shipped UI: no slot, no props, just a
    // <button> the conversation service inserts when text is selected there. Its
    // label comes from the DSH locale, so a small list covers the supported ones
    // and anything else on the page is left alone.
    const HOST_QUOTE_LABELS = ['引用文本', 'Quote text'];
    function isHostQuotePill(node) {
      if (!node || node.nodeType !== 1 || String(node.tagName || '').toUpperCase() !== 'BUTTON') return false;
      const label = String(node.textContent || '').trim();
      if (label === '') return false;
      return HOST_QUOTE_LABELS.indexOf(label) >= 0;
    }

    function paintHostQuotePill(node) {
      const nodeStyle = node.style;
      if (typeof nodeStyle.backgroundImage === 'string' && nodeStyle.backgroundImage.indexOf('linear-gradient') === 0) return;
      if (!node || !node.style) return;
      node.style.backgroundImage = `linear-gradient(${ACCENT_SURFACE}, ${ACCENT_SURFACE})`;
      node.style.borderColor = ACCENT_EDGE;
      node.style.color = 'var(--dsw-alias-label-primary)';
      node.style.fontWeight = '600';
    }

    // Sweep once, then keep watching: the pill is created and destroyed with the
    // selection, so there is no single moment to style it at.
    function tintHostQuotePills(enabled) {
      if (!enabled) return () => {};
      if (typeof document === 'undefined' || !document) return () => {};
      if (typeof document.querySelectorAll !== 'function') return () => {};
      let frame = 0;
      const sweep = () => {
        frame = 0;
        const buttons = document.querySelectorAll('button');
        for (let index = 0; index < buttons.length; index += 1) {
          if (isHostQuotePill(buttons[index])) paintHostQuotePill(buttons[index]);
        }
      };
      sweep();
      const Observer = typeof window !== 'undefined' && window ? window.MutationObserver : undefined;
      if (typeof Observer !== 'function') return () => {};
      const observer = new Observer(() => {
        if (frame) return;
        if (typeof window.requestAnimationFrame === 'function') {
          frame = window.requestAnimationFrame(sweep);
        } else {
          frame = 1;
          sweep();
        }
      });
      // A host re-render can swap the class name instead of mounting a new
      // button, so watch that attribute too; the painter is idempotent, so the
      // extra callbacks cannot loop.
      observer.observe(document.body || document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class'],
      });
      return () => {
        observer.disconnect();
        if (frame && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(frame);
      };
    }

    function phaseLabel(dictionary, phase) {
      if (phase === 'plan') return dictionary.fishPhasePlan;
      if (phase === 'rewrite') return dictionary.fishPhaseRewrite;
      return dictionary.fishWorking;
    }

    // The desktop shell marks top-level UI bands as window-drag regions
    // (`-webkit-app-region: drag`). Everything this plugin portals to <body>
    // would inherit that, so a click on a floating button would drag the window
    // instead of pressing it. Same defence dsh-better-sidebar ships.
    const NO_DRAG = { WebkitAppRegion: 'no-drag' };

    // Tint shared by the floating entry points so they read as controls rather
    // than as part of the page (a white chip on white paper disappears).
    // ----------------------------------------------------------------
    // Theme layer. The host flips its palette by swapping token values on
    // <body>, and two of the tokens this plugin used to lean on invert their
    // polarity between themes:
    //   * --dsw-alias-brand-primary is near-black in light mode but
    //     near-white in dark mode, so using it as a tint painted
    //     white-on-white labels in dark mode (invisible) and as a button
    //     surface it produced a white button with white text;
    //   * --dsw-alias-bg-overlay is a pale grey in light mode (which is why
    //     the light panels look right) but a mid grey scrim in dark mode,
    //     which flattened secondary text to roughly 3.8:1.
    // So every colour below goes through our own variables, defined once per
    // theme; CSS recomputes them when the theme class on <body> changes, so no
    // JS listener is needed. Each use site also carries a fallback inside
    // var(--x, <old value>) in case this style block was never injected.
    const THEME_STYLE_ID = 'dsh-sidebar-quote-theme';
    const THEME_CSS = [
      ':root{',
      '--sbq-surface:var(--dsw-alias-bg-overlay);',
      '--sbq-inset:var(--dsw-alias-bg-base);',
      '--sbq-fill-subtle:rgba(0, 0, 0, 0.05);',
      '--sbq-accent-ink:rgb(30, 78, 180);',
      '--sbq-accent-surface:color-mix(in srgb, rgb(30, 78, 180) 12%, var(--dsw-alias-bg-overlay));',
      '--sbq-accent-surface-hover:color-mix(in srgb, rgb(30, 78, 180) 20%, var(--dsw-alias-bg-overlay));',
      '--sbq-accent-edge:color-mix(in srgb, rgb(30, 78, 180) 38%, var(--dsw-alias-border-l2));',
      '--sbq-accent-fill:color-mix(in srgb, rgb(30, 78, 180) 14%, transparent);',
      '--sbq-primary-bg:var(--dsw-alias-brand-primary);',
      '--sbq-primary-ink:var(--dsw-alias-bg-base);',
      '--sbq-shade:rgba(0, 0, 0, 0.05);',
      '--sbq-shadow-soft:0 6px 18px rgba(0, 0, 0, 0.22);',
      '--sbq-shadow-strong:0 14px 40px rgba(0, 0, 0, 0.30);',
      '}',
      'body[data-ds-dark-theme]{',
      '--sbq-surface:var(--dsw-alias-bg-layer-2);',
      '--sbq-inset:var(--dsw-alias-bg-layer-1);',
      '--sbq-fill-subtle:rgba(255, 255, 255, 0.07);',
      '--sbq-accent-ink:rgb(160, 192, 255);',
      '--sbq-accent-surface:color-mix(in srgb, rgb(160, 192, 255) 16%, var(--dsw-alias-bg-layer-2));',
      '--sbq-accent-surface-hover:color-mix(in srgb, rgb(160, 192, 255) 24%, var(--dsw-alias-bg-layer-2));',
      '--sbq-accent-edge:color-mix(in srgb, rgb(160, 192, 255) 46%, var(--dsw-alias-border-l2));',
      '--sbq-accent-fill:color-mix(in srgb, rgb(160, 192, 255) 18%, transparent);',
      '--sbq-shade:rgba(0, 0, 0, 0.38);',
      '--sbq-shadow-soft:0 6px 18px rgba(0, 0, 0, 0.45);',
      '--sbq-shadow-strong:0 14px 40px rgba(0, 0, 0, 0.55);',
      '}',
    ].join('\n');

    function ensureThemeStyle() {
      if (typeof document === 'undefined' || !document.head) return null;
      let node = document.getElementById(THEME_STYLE_ID);
      if (!node) {
        node = document.createElement('style');
        node.id = THEME_STYLE_ID;
        node.textContent = THEME_CSS;
        document.head.appendChild(node);
        return node;
      }
      if (node.textContent !== THEME_CSS) node.textContent = THEME_CSS;
      return node;
    }

    const ACCENT_INK = 'var(--sbq-accent-ink, rgb(30, 78, 180))';
    const ACCENT_SURFACE = 'var(--sbq-accent-surface, color-mix(in srgb, rgb(30, 78, 180) 12%, var(--dsw-alias-bg-overlay)))';
    const ACCENT_SURFACE_HOVER = 'var(--sbq-accent-surface-hover, color-mix(in srgb, rgb(30, 78, 180) 20%, var(--dsw-alias-bg-overlay)))';
    const ACCENT_EDGE = 'var(--sbq-accent-edge, color-mix(in srgb, rgb(30, 78, 180) 38%, var(--dsw-alias-border-l2)))';
    const ACCENT_FILL = 'var(--sbq-accent-fill, color-mix(in srgb, rgb(30, 78, 180) 14%, transparent))';
    const SHADOW_SOFT = 'var(--sbq-shadow-soft, 0 6px 18px rgba(0, 0, 0, 0.22))';
    const SHADOW_STRONG = 'var(--sbq-shadow-strong, 0 14px 40px rgba(0, 0, 0, 0.30))';
    const SHADE = 'var(--sbq-shade, rgba(0, 0, 0, 0.05))';
    const FILL_SUBTLE = 'var(--sbq-fill-subtle, rgba(0, 0, 0, 0.05))';

    const BUBBLE_STYLE = [
      'position:absolute',
      'z-index:2147483000',
      'pointer-events:auto',
      '-webkit-app-region:no-drag',
      'display:none',
      'align-items:center',
      'gap:6px',
      'padding:4px 9px',
      'border-radius:8px',
      'border:1px solid ' + ACCENT_EDGE,
      'background:' + ACCENT_SURFACE,
      'color:var(--dsw-alias-label-primary)',
      'font-weight:600',
      'font-size:12.5px',
      'line-height:1.2',
      'font-family:inherit',
      'white-space:nowrap',
      'cursor:pointer',
      '-webkit-user-select:none',
      'user-select:none',
      'box-shadow:' + SHADOW_SOFT,
      'transform:translateX(-100%)',
    ].join(';');

    function elementOf(node) {
      if (!node) return null;
      return node.nodeType === 1 ? node : node.parentElement || null;
    }

    // Every document preview that renders selectable text. PDF and Office
    // previews arrive as PDF.js text layers; Markdown, code and plain text
    // previews render their own DOM inside the sidebar preview frame.
    const PREVIEW_SELECTORS = [
      '.textLayer',
      '[data-document-markdown]',
      '[data-textpreview-content]',
      '[data-code-preview]',
    ];

    // Depth from the document root; used to pick the NEAREST matching preview
    // container. Testing the selectors in list order would let a distant
    // ancestor win over a closer one (a code preview sits inside a content
    // pane, and the pane would otherwise be reported as the selection host).
    function depthOf(node) {
      let depth = 0;
      let cursor = node;
      while (cursor) {
        depth += 1;
        cursor = cursor.parentElement || null;
      }
      return depth;
    }

    function previewHostOf(node) {
      const element = elementOf(node);
      if (!element || !element.closest) return null;
      // Never quote the conversation transcript or an editable field. The
      // transcript is excluded on purpose: selecting a sentence in a chat
      // message to quote it back is not this plugin's job, and popping a bubble
      // mid-conversation is pure noise.
      if (element.closest('[contenteditable="true"]')) return null;
      if (element.closest('[data-slot="conversation.chat.flow"]')) return null;
      if (element.closest('textarea, input, [role="textbox"]')) return null;
      let nearest = null;
      let nearestDepth = -1;
      for (let index = 0; index < PREVIEW_SELECTORS.length; index += 1) {
        const found = element.closest(PREVIEW_SELECTORS[index]);
        if (!found) continue;
        const depth = depthOf(found);
        if (depth > nearestDepth) {
          nearest = found;
          nearestDepth = depth;
        }
      }
      return nearest;
    }

    function styleOf(node) {
      try {
        return window.getComputedStyle(node) || {};
      } catch (error) {
        return {};
      }
    }

    // A scroll container is a bad containing block: its border box stays put in
    // the viewport while its content scrolls, so an absolutely positioned child
    // that is offset from a range rect drifts by (scrollTop, scrollLeft) — the
    // deeper it scrolls, the worse the miss. Skip those and anchor higher up.
    function isScrollContainer(node) {
      const style = styleOf(node);
      const scrolls = (value) => {
        const text = String(value || '').toLowerCase();
        return text === 'auto' || text === 'scroll' || text === 'overlay';
      };
      return scrolls(style.overflowY) || scrolls(style.overflowX);
    }

    // The bubble is absolutely positioned, so it must live inside an element
    // that establishes a containing block — but never inside a scroll container.
    // PDF text layers already position themselves (and there drifting with the
    // page is correct, since the text drifts too); Markdown and plain text need
    // the nearest non-scrolling positioned ancestor.
    function anchoredHostOf(container) {
      let node = container;
      while (node && node !== document.body && node !== document.documentElement) {
        const position = String(styleOf(node).position || '').toLowerCase();
        const positioned = Boolean(position) && position !== 'static';
        if (positioned && !isScrollContainer(node)) return node;
        node = node.parentElement;
      }
      return null;
    }

    // Which file the selection came from. Quoting a passage out of a long
    // document is only useful if you can still tell afterwards where it came
    // from, and the preview header already carries the path.
    function quoteSourceOf(container) {
      try {
        const root = container && container.closest ? container.closest('[data-document-preview]') : null;
        if (!root) return '';
        const label = root.querySelector('[data-textpreview-path]');
        const raw = label ? String(label.textContent || '').trim() : '';
        if (!raw) return '';
        const parts = raw.split(/[\\/]/u).filter(Boolean);
        return parts.length > 0 ? parts[parts.length - 1] : raw;
      } catch (error) {
        return '';
      }
    }

    // Current selection when it belongs to a previewed document's selectable
    // text: PDF and Office (converted to PDF), plus Markdown, code and plain
    // text previews.
    function readSelection() {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
      const text = selection.toString().trim();
      if (!text) return null;

      const range = selection.getRangeAt(0);
      const container = previewHostOf(range.startContainer)
        || previewHostOf(range.endContainer)
        || previewHostOf(range.commonAncestorContainer);
      if (!container || !container.isConnected) return null;

      const anchor = elementOf(range.commonAncestorContainer);
      if (anchor && anchor.closest && anchor.closest('[contenteditable="true"]')) return null;

      const host = anchoredHostOf(container);
      if (!host || !host.isConnected) return null;

      const rects = range.getClientRects();
      const first = rects && rects.length > 0 ? rects[0] : range.getBoundingClientRect();
      if (!first || (first.width === 0 && first.height === 0)) return null;

      return {
        text,
        host,
        rect: { left: first.left, right: first.right, top: first.top, bottom: first.bottom },
        source: quoteSourceOf(container),
      };
    }

    // ---- image regions ------------------------------------------------------
    // A PDF page is one canvas, so a picture inside a Word or PPT document has
    // no element of its own to click. The honest target is the rectangle the
    // user drags over it: the crop happens here, the host half writes it to
    // disk, and the agent can then open exactly the pixels that were framed.
    const PDF_PREVIEW_SELECTOR = 'section[data-pdf-preview]';
    // The document preview's own PdfPage renders `div[data-pdf-page="<n>"]`; the
    // `data-page-number` attribute belongs to pdf.js' bundled viewer, which this
    // preview does not use. Getting this wrong fails silently — no page means no
    // crop, and no crop means the card never opens.
    const PDF_PAGE_SELECTOR = 'section[data-pdf-preview] [data-pdf-page]';
    const CROP_MAX_EDGE = 1400;
    const CROP_MAX_CHARS = 6000000;
    const CROP_MIN_SIDE = 8;

    // The crop handle follows the preview's scrollport: it is only offered where
    // pages are actually rendered, and never floats over an unrelated tab.
    function pdfScrollport() {
      const section = document.querySelector(PDF_PREVIEW_SELECTOR);
      if (!section || !section.isConnected) return null;
      const scroller = section.closest('[data-textpreview-body]');
      const box = (scroller || section).getBoundingClientRect();
      if (!box || box.width < 40 || box.height < 40) return null;
      return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    }

    function pdfPageAt(x, y) {
      const pages = document.querySelectorAll(PDF_PAGE_SELECTOR);
      for (let index = 0; index < pages.length; index += 1) {
        const page = pages[index];
        const box = page.getBoundingClientRect();
        if (box.width > 0 && box.height > 0
          && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
          return { page, box };
        }
      }
      return null;
    }

    // A page under the drag: the one holding the middle of the box, else the one
    // it overlaps most, else the nearest one. Dragging across the gap between two
    // pages should still land on the page the user mostly covered, not on nothing.
    function pdfPageForBox(box) {
      const pages = document.querySelectorAll(PDF_PAGE_SELECTOR);
      const found = [];
      for (let index = 0; index < pages.length; index += 1) {
        const page = pages[index];
        const rect = page.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) continue;
        found.push({ page, box: rect });
      }
      if (found.length === 0) return null;
      const middleX = (box.left + box.right) / 2;
      const middleY = (box.top + box.bottom) / 2;
      const holding = pdfPageAt(middleX, middleY);
      if (holding) return holding;
      const overlapOf = (rect) => {
        const width = Math.min(box.right, rect.right) - Math.max(box.left, rect.left);
        const height = Math.min(box.bottom, rect.bottom) - Math.max(box.top, rect.top);
        return width > 0 && height > 0 ? width * height : 0;
      };
      const distanceOf = (rect) => {
        const dx = middleX < rect.left ? rect.left - middleX : (middleX > rect.right ? middleX - rect.right : 0);
        const dy = middleY < rect.top ? rect.top - middleY : (middleY > rect.bottom ? middleY - rect.bottom : 0);
        return dx * dx + dy * dy;
      };
      let best = null;
      let bestOverlap = 0;
      for (let index = 0; index < found.length; index += 1) {
        const area = overlapOf(found[index].box);
        if (area > bestOverlap) { best = found[index]; bestOverlap = area; }
      }
      if (best) return best;
      let nearest = null;
      let nearestDistance = Infinity;
      for (let index = 0; index < found.length; index += 1) {
        const distance = distanceOf(found[index].box);
        if (distance < nearestDistance) { nearest = found[index]; nearestDistance = distance; }
      }
      return nearest;
    }

    function pageCanvas(page) {
      const canvases = page.querySelectorAll('canvas');
      let best = null;
      let bestArea = 0;
      for (let index = 0; index < canvases.length; index += 1) {
        const canvas = canvases[index];
        const area = (canvas.width || 0) * (canvas.height || 0);
        if (area > bestArea) {
          best = canvas;
          bestArea = area;
        }
      }
      return best;
    }

    // Position inside the printed page as a fraction: the only way to name a
    // place that survives a different zoom, window size or page count.
    function pageFraction(box, x, y) {
      const clamp = (value) => Math.min(1, Math.max(0, value));
      return {
        x: clamp((x - box.left) / (box.width || 1)),
        y: clamp((y - box.top) / (box.height || 1)),
      };
    }

    function cropImage(page, box, startX, startY, endX, endY) {
      const canvas = pageCanvas(page);
      if (!canvas || !canvas.width || !canvas.height) return null;
      // Map viewport coordinates onto the canvas through the canvas' own display
      // box, not the page's: a fit-width zoom scales the surface, so the two can
      // disagree. Inside that box the box may hang over the edge, hence the clamp.
      const display = typeof canvas.getBoundingClientRect === 'function'
        ? canvas.getBoundingClientRect()
        : box;
      const displayWidth = display && display.width ? display.width : 0;
      const displayHeight = display && display.height ? display.height : 0;
      if (!displayWidth || !displayHeight) return null;
      const left = Math.max(0, Math.min(startX, endX) - display.left);
      const top = Math.max(0, Math.min(startY, endY) - display.top);
      const right = Math.min(displayWidth, Math.max(startX, endX) - display.left);
      const bottom = Math.min(displayHeight, Math.max(startY, endY) - display.top);
      const width = right - left;
      const height = bottom - top;
      if (width < CROP_MIN_SIDE || height < CROP_MIN_SIDE) return null;
      const scaleX = canvas.width / displayWidth;
      const scaleY = canvas.height / displayHeight;
      const sx = Math.round(left * scaleX);
      const sy = Math.round(top * scaleY);
      const sw = Math.max(1, Math.round(width * scaleX));
      const sh = Math.max(1, Math.round(height * scaleY));
      const shrink = Math.min(1, CROP_MAX_EDGE / Math.max(sw, sh));
      const outWidth = Math.max(1, Math.round(sw * shrink));
      const outHeight = Math.max(1, Math.round(sh * shrink));
      const target = document.createElement('canvas');
      target.width = outWidth;
      target.height = outHeight;
      const painter = target.getContext && target.getContext('2d');
      if (!painter || typeof painter.drawImage !== 'function') return null;
      painter.drawImage(canvas, sx, sy, sw, sh, 0, 0, outWidth, outHeight);
      const dataUrl = typeof target.toDataURL === 'function'
        ? target.toDataURL('image/jpeg', 0.86)
        : '';
      if (!dataUrl || dataUrl.indexOf('base64,') < 0 || dataUrl.length > CROP_MAX_CHARS) return null;
      return { dataUrl, width: outWidth, height: outHeight };
    }

    function pageNumberOf(page) {
      const raw = page && page.getAttribute
        ? (page.getAttribute('data-pdf-page') || page.getAttribute('data-page-number'))
        : '';
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    }

    // What the composer shows for a framed picture: the page and the framed part
    // of it, in the same words the agent will use to find the picture again.
    function cropLabel(source, pageNumber, start, end) {
      const pct = (value) => `${Math.round(value * 100)}%`;
      const horizontal = `横向 ${pct(Math.min(start.x, end.x))}–${pct(Math.max(start.x, end.x))}`;
      const vertical = `纵向 ${pct(Math.min(start.y, end.y))}–${pct(Math.max(start.y, end.y))}`;
      const where = source ? `${source} 第 ${pageNumber} 页` : `第 ${pageNumber} 页`;
      return `图片区域 · ${where} · ${horizontal}，${vertical}`;
    }

    function cardGeometry(rect) {
      const width = 320;
      const maxLeft = Math.max(8, window.innerWidth - width - 12);
      const left = Math.min(Math.max(12, rect.left), maxLeft);
      const estimatedHeight = 210;
      let top = rect.bottom + 8;
      if (top + estimatedHeight > window.innerHeight - 8) {
        top = Math.max(8, rect.top - estimatedHeight);
      }
      return { left, top, width };
    }

    const CARD_STYLE = {
      position: 'fixed',
      zIndex: 2147483600,
      pointerEvents: 'auto',
      ...NO_DRAG,
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      padding: '10px',
      borderRadius: '10px',
      border: `1px solid ${BORDER}`,
      background: SURFACE,
      color: LABEL,
      boxShadow: SHADOW_STRONG,
      fontFamily: 'inherit',
    };

    const QUOTE_PREVIEW_STYLE = {
      maxHeight: '58px',
      overflow: 'hidden',
      paddingLeft: '7px',
      borderLeft: `2px solid ${BORDER}`,
      color: LABEL_2,
      fontSize: '11.5px',
      lineHeight: 1.45,
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
      userSelect: 'none',
    };

    const TEXTAREA_STYLE = {
      width: '100%',
      boxSizing: 'border-box',
      minHeight: '58px',
      maxHeight: '180px',
      resize: 'none',
      padding: '7px 9px',
      borderRadius: '7px',
      border: `1px solid ${BORDER}`,
      background: BG_BASE,
      color: LABEL,
      fontSize: '13px',
      lineHeight: 1.5,
      fontFamily: 'inherit',
      outline: 'none',
    };

    const ROW_STYLE = {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: '6px',
    };

    // Only the body scrolls, never the panel box. The action row lives outside
    // the scrolling area, so a long rewrite cannot push the buttons out of the
    // panel -- that was the bug where "write to the composer" was on screen but
    // unclickable.
    const PANEL_STYLE = {
      position: 'fixed',
      zIndex: 2147483600,
      pointerEvents: 'auto',
      ...NO_DRAG,
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      padding: '12px',
      boxSizing: 'border-box',
      borderRadius: '10px',
      border: `1px solid ${BORDER}`,
      background: SURFACE,
      color: LABEL,
      boxShadow: SHADOW_STRONG,
      fontFamily: 'inherit',
      overflow: 'hidden',
    };

    const PANEL_HEADER_STYLE = {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '6px',
      flex: 'none',
      cursor: 'move',
      touchAction: 'none',
      userSelect: 'none',
      fontSize: '13px',
      fontWeight: 600,
    };

    const PANEL_BODY_STYLE = {
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      minHeight: 0,
      flex: '1 1 auto',
      overflowY: 'auto',
      overflowX: 'hidden',
    };

    const PANEL_ROW_STYLE = {
      ...ROW_STYLE,
      flex: 'none',
    };

    const PANEL_CLOSE_STYLE = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '20px',
      height: '20px',
      padding: 0,
      border: 'none',
      borderRadius: '6px',
      background: 'transparent',
      color: LABEL_2,
      fontSize: '15px',
      lineHeight: 1,
      fontFamily: 'inherit',
      cursor: 'pointer',
      flex: 'none',
    };

    const PREVIEW_TEXT_STYLE = {
      flex: 'none',
      padding: '8px 10px',
      borderRadius: '7px',
      border: `1px solid ${BORDER}`,
      background: BG_BASE,
      color: LABEL,
      fontSize: '12.5px',
      lineHeight: 1.55,
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
      userSelect: 'text',
    };

    const META_LABEL_STYLE = {
      color: LABEL_2,
      fontSize: '11.5px',
      lineHeight: 1.5,
    };

    function buttonStyle(primary) {
      return {
        padding: '4px 12px',
        borderRadius: '6px',
        border: primary ? 'none' : `1px solid ${BORDER}`,
        background: primary ? 'var(--sbq-primary-bg, var(--dsw-alias-brand-primary))' : 'transparent',
        color: primary ? 'var(--sbq-primary-ink, var(--dsw-alias-bg-base))' : LABEL_2,
        fontSize: '12.5px',
        lineHeight: 1.4,
        fontFamily: 'inherit',
        cursor: 'pointer',
      };
    }

    function QuoteSelection(props) {
      const strings = props.strings;
      const [selection, setSelection] = React.useState(null);
      const [composing, setComposing] = React.useState(false);
      const [draft, setDraft] = React.useState('');
      const [status, setStatus] = React.useState(null);
      // Image framing: `previewBox` is where the crop handle may appear,
      // `cropping` is the drag mode, `marquee` is the rectangle being drawn.
      const [previewBox, setPreviewBox] = React.useState(null);
      const [cropping, setCropping] = React.useState(false);
      const [marquee, setMarquee] = React.useState(null);
      const cropRef = React.useRef(null);

      const composingRef = React.useRef(false);
      const statusRef = React.useRef(null);
      const pendingRef = React.useRef(null);
      const cardRef = React.useRef(null);
      const textareaRef = React.useRef(null);

      composingRef.current = composing;
      statusRef.current = status;

      // The anchored trigger button lives inside the document's text layer for
      // its whole lifetime; it is plain DOM because React cannot mount into
      // another plugin's subtree.
      React.useEffect(() => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'dsh-sidebar-quote-bubble';
        button.textContent = strings.quote;
        button.title = strings.quote;
        button.setAttribute('aria-label', strings.quote);
        button.style.cssText = BUBBLE_STYLE;
        const tint = () => { button.style.background = ACCENT_SURFACE; };
        const tintHover = () => { button.style.background = ACCENT_SURFACE_HOVER; };
        button.addEventListener('mouseenter', tintHover);
        button.addEventListener('mouseleave', tint);

        let frame = 0;

        const hide = () => { button.style.display = 'none'; };

        const place = () => {
          frame = 0;
          if (composingRef.current || statusRef.current) {
            hide();
            return;
          }
          const found = readSelection();
          if (!found) {
            hide();
            pendingRef.current = null;
            return;
          }
          const hostRect = found.host.getBoundingClientRect();
          const layoutWidth = found.host.offsetWidth || 0;
          const layoutHeight = found.host.offsetHeight || 0;
          // A transformed ancestor (zoom / slide animation) scales rendered
          // pixels; convert visual offsets back into layout units.
          const scaleX = layoutWidth > 0 ? hostRect.width / layoutWidth : 1;
          const scaleY = layoutHeight > 0 ? hostRect.height / layoutHeight : 1;
          const maxLeft = Math.max((layoutWidth || hostRect.width) - 6, 6);
          const maxTop = Math.max(layoutHeight || hostRect.height, 0);

          let left = (found.rect.right - hostRect.left) / (scaleX || 1);
          let top = (found.rect.top - hostRect.top) / (scaleY || 1) - 32;
          if (top < 2) top = (found.rect.bottom - hostRect.top) / (scaleY || 1) + 6;
          left = Math.min(Math.max(left, 6), maxLeft);
          if (maxTop > 0) top = Math.min(Math.max(top, 2), maxTop - 4);

          if (button.parentNode !== found.host) {
            try {
              found.host.appendChild(button);
            } catch (error) {
              console.error('[sidebar-quote] cannot anchor the trigger', error);
              hide();
              return;
            }
          }
          pendingRef.current = { text: found.text, rect: found.rect };
          button.style.left = `${left}px`;
          button.style.top = `${top}px`;
          button.style.display = 'inline-flex';
        };

        const schedule = () => {
          if (frame) return;
          frame = window.requestAnimationFrame(place);
        };

        // Closing the sidebar removes the anchor without firing a selection or
        // scroll event, so the trigger would otherwise stay pinned to a dead
        // node. A cheap tick is enough: `place` already hides when the anchor is
        // gone.
        let tick = 0;
        if (typeof window.setInterval === 'function') {
          tick = window.setInterval(() => {
            if (button.parentNode && !button.parentNode.isConnected) hide();
            schedule();
          }, 700);
        }

        const onMouseDown = (event) => {
          event.preventDefault();
          event.stopPropagation();
        };

        const onClick = (event) => {
          event.preventDefault();
          event.stopPropagation();
          const pending = pendingRef.current;
          if (!pending) return;
          hide();
          setSelection(pending);
          setDraft('');
          setComposing(true);
        };

        button.addEventListener('mousedown', onMouseDown);
        button.addEventListener('click', onClick);
        document.addEventListener('selectionchange', schedule);
        document.addEventListener('mouseup', schedule, true);
        document.addEventListener('keyup', schedule, true);
        window.addEventListener('scroll', schedule, true);
        window.addEventListener('resize', schedule);

        return () => {
          document.removeEventListener('selectionchange', schedule);
          document.removeEventListener('mouseup', schedule, true);
          document.removeEventListener('keyup', schedule, true);
          window.removeEventListener('scroll', schedule, true);
          window.removeEventListener('resize', schedule);
          if (frame) window.cancelAnimationFrame(frame);
          if (tick && typeof window.clearInterval === 'function') window.clearInterval(tick);
          button.removeEventListener('mousedown', onMouseDown);
          button.removeEventListener('click', onClick);
          button.removeEventListener('mouseenter', tintHover);
          button.removeEventListener('mouseleave', tint);
          button.remove();
        };
      }, [strings.quote]);

      // Focus the question field as soon as the card opens.
      React.useEffect(() => {
        if (composing && textareaRef.current) textareaRef.current.focus();
      }, [composing]);

      // Track the PDF preview so the crop handle appears over it and disappears
      // with it. A short poll keeps up with tab switches, which fire no event we
      // could listen to.
      React.useEffect(() => {
        const update = () => {
          const box = pdfScrollport();
          setPreviewBox((previous) => {
            if (!box) return previous === null ? previous : null;
            if (previous
              && Math.abs(previous.left - box.left) < 1
              && Math.abs(previous.top - box.top) < 1
              && Math.abs(previous.right - box.right) < 1
              && Math.abs(previous.bottom - box.bottom) < 1) return previous;
            return box;
          });
        };
        update();
        const timer = window.setInterval(update, 600);
        window.addEventListener('scroll', update, true);
        window.addEventListener('resize', update);
        return () => {
          window.clearInterval(timer);
          window.removeEventListener('scroll', update, true);
          window.removeEventListener('resize', update);
        };
      }, []);

      const startCrop = () => {
        if (cropping) return;
        setComposing(false);
        setDraft('');
        setSelection(null);
        cropRef.current = null;
        setMarquee(null);
        setCropping(true);
      };

      const cancelCrop = () => {
        cropRef.current = null;
        setMarquee(null);
        setCropping(false);
      };

      // Escape leaves framing mode the same way it leaves the question card.
      // A release outside the drag surface must also finish the box, otherwise
      // the user is stuck in framing mode with a rectangle they cannot commit.
      React.useEffect(() => {
        if (!cropping) return undefined;
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          cropRef.current = null;
          setMarquee(null);
          setCropping(false);
        };
        const onPointerUp = () => {
          if (!cropRef.current) return;
          finishCrop();
        };
        window.addEventListener('keydown', onKeyDown, true);
        window.addEventListener('mouseup', onPointerUp, true);
        return () => {
          window.removeEventListener('keydown', onKeyDown, true);
          window.removeEventListener('mouseup', onPointerUp, true);
        };
      }, [cropping]);

      const cropPointerDown = (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const startX = event.clientX;
        const startY = event.clientY;
        cropRef.current = { startX, startY, endX: startX, endY: startY };
        setMarquee({ left: startX, top: startY, width: 0, height: 0 });
      };

      const cropPointerMove = (event) => {
        const drag = cropRef.current;
        if (!drag) return;
        drag.endX = event.clientX;
        drag.endY = event.clientY;
        setMarquee({
          left: Math.min(drag.startX, drag.endX),
          top: Math.min(drag.startY, drag.endY),
          width: Math.abs(drag.endX - drag.startX),
          height: Math.abs(drag.endY - drag.startY),
        });
      };

      const finishCrop = () => {
        const drag = cropRef.current;
        cropRef.current = null;
        setMarquee(null);
        setCropping(false);
        if (!drag) return;
        const box = {
          left: Math.min(drag.startX, drag.endX),
          top: Math.min(drag.startY, drag.endY),
          right: Math.max(drag.startX, drag.endX),
          bottom: Math.max(drag.startY, drag.endY),
        };
        // Every way out of here says something: a silent return looks like the
        // feature is broken, which is exactly how it was reported.
        const complain = (text, x, y) => {
          setStatus({ text, rect: { left: x, right: x, top: y, bottom: y } });
        };
        if (box.right - box.left < CROP_MIN_SIDE || box.bottom - box.top < CROP_MIN_SIDE) {
          complain(strings.cropTooSmall, box.left, box.top);
          return;
        }
        try {
          const target = pdfPageForBox(box);
          if (!target) {
            complain(strings.cropNoPage, box.left, box.top);
            return;
          }
          const start = pageFraction(target.box, drag.startX, drag.startY);
          const end = pageFraction(target.box, drag.endX, drag.endY);
          const shot = cropImage(target.page, target.box, drag.startX, drag.startY, drag.endX, drag.endY);
          const source = quoteSourceOf(target.page);
          if (!shot) {
            complain(strings.cropFailed, box.left, box.top);
            return;
          }
          const pageNumber = pageNumberOf(target.page);
          setDraft('');
          setSelection({
            text: cropLabel(source, pageNumber, start, end),
            rect: box,
            source,
            crop: {
              dataUrl: shot.dataUrl,
              page: pageNumber,
              start,
              end,
              width: shot.width,
              height: shot.height,
            },
          });
          setComposing(true);
        } catch (error) {
          window.console && window.console.error && window.console.error('[sidebar-quote] crop failed', error);
          complain(strings.cropFailed, box.left, box.top);
        }
      };

      // Clicking anywhere outside the card dismisses it.
      React.useEffect(() => {
        if (!composing) return;
        const onDown = (event) => {
          if (cardRef.current && !cardRef.current.contains(event.target)) {
            setComposing(false);
            setDraft('');
          }
        };
        document.addEventListener('mousedown', onDown, true);
        return () => document.removeEventListener('mousedown', onDown, true);
      }, [composing]);

      // Sent / error feedback is transient.
      React.useEffect(() => {
        if (!status) return;
        const timer = window.setTimeout(() => setStatus(null), 1600);
        return () => window.clearTimeout(timer);
      }, [status]);

      const close = () => {
        setComposing(false);
        setDraft('');
      };

      const send = () => {
        if (!selection) return;
        // Truncating a quote silently would hand the model a passage whose tail
        // is missing while the draft still looks complete, so the cut is
        // reported in the confirmation instead of being hidden.
        const truncated = selection.text.length > MAX_QUOTE_CHARS;
        const quote = truncated ? selection.text.slice(0, MAX_QUOTE_CHARS) : selection.text;
        const question = draft.trim();
        // A framed picture travels as pixels plus its coordinates: the bridge
        // saves the pixels first, then stores the passage with the saved path.
        const handled = emitAsk({
          quote,
          question,
          // The framed pixels already sit in `selection.crop`; the file name is
          // attached because that is what the toast and the agent both see.
          crop: selection.crop ? { ...selection.crop, source: selection.source } : null,
        });
        setSelection(null);
        setComposing(false);
        setDraft('');
        setStatus({
          text: handled
            ? (truncated ? strings.storedTrimmed : strings.stored)
            : strings.unavailable,
          rect: selection.rect,
        });
      };

      const onTextareaKeyDown = (event) => {
        event.stopPropagation();
        // Chinese IME candidacy owns the keyboard: Escape cancels the candidate
        // window and Enter commits it, so neither may reach this handler.
        const native = event.nativeEvent || {};
        if (native.isComposing || native.keyCode === 229) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
          return;
        }
        if (event.key !== 'Enter' || event.shiftKey) return;
        event.preventDefault();
        send();
      };

      const overlays = [];
      if (composing && selection) {
        const geometry = cardGeometry(selection.rect);
        const card = h('div', {
          ref: cardRef,
          className: 'dsh-sidebar-quote-card',
          style: { ...CARD_STYLE, left: `${geometry.left}px`, top: `${geometry.top}px`, width: `${geometry.width}px` },
          onMouseDown: (event) => event.stopPropagation(),
        }, [
          h('div', {
            key: 'quote',
            style: QUOTE_PREVIEW_STYLE,
            title: selection.text,
          }, selection.text.length > 180 ? `${selection.text.slice(0, 180)}…` : selection.text),
          selection.source ? h('div', {
            key: 'source',
            style: META_LABEL_STYLE,
          }, selection.source) : null,
          h('textarea', {
            key: 'input',
            ref: textareaRef,
            value: draft,
            rows: 2,
            placeholder: strings.placeholder,
            style: TEXTAREA_STYLE,
            onChange: (event) => setDraft(event.target.value),
            onKeyDown: onTextareaKeyDown,
          }),
          h('div', { key: 'row', style: ROW_STYLE }, [
            h('button', {
              key: 'cancel',
              type: 'button',
              style: buttonStyle(false),
              onClick: (event) => { event.preventDefault(); close(); },
            }, strings.cancel),
            h('button', {
              key: 'send',
              type: 'button',
              style: buttonStyle(true),
              onClick: (event) => { event.preventDefault(); send(); },
            }, strings.send),
          ]),
        ]);
        overlays.push(createPortal
          ? createPortal(card, document.body)
          : h('div', { style: { position: 'fixed', left: `${geometry.left}px`, top: `${geometry.top}px`, zIndex: 2147483600 } }, card));
      }

      // The framing handle only exists while a PDF page is on screen: pictures in a
      // Word or PPT document arrive as pixels, so a rectangle is the only way to
      // point at one.
      if (previewBox && !composing && !cropping) {
        const pill = h('button', {
          key: 'crop',
          type: 'button',
          className: 'dsh-sidebar-quote-crop-pill',
          title: strings.cropHint,
          style: {
            position: 'fixed',
            left: `${Math.max(8, previewBox.right - 150)}px`,
            top: `${previewBox.top + 8}px`,
            zIndex: 2147483000,
            padding: '4px 10px',
            borderRadius: '999px',
            border: `1px solid ${ACCENT_EDGE}`,
            // Fallback first, tint second: an unsupported color-mix() drops only
            // the second declaration and leaves an opaque surface behind.
            background: SURFACE,
            backgroundImage: `linear-gradient(${ACCENT_SURFACE}, ${ACCENT_SURFACE})`,
            color: ACCENT_INK,
            fontWeight: 600,
            fontSize: '12px',
            lineHeight: 1.4,
            fontFamily: 'inherit',
            cursor: 'pointer',
            ...NO_DRAG,
            boxShadow: SHADOW_SOFT,
          },
          onClick: (event) => {
            event.preventDefault();
            event.stopPropagation();
            startCrop();
          },
        }, strings.cropPill);
        overlays.push(createPortal ? createPortal(pill, document.body) : pill);
      }

      if (cropping) {
        const originLeft = previewBox ? previewBox.left : 0;
        const originTop = previewBox ? previewBox.top : 0;
        const shade = h('div', {
          key: 'crop-shade',
          className: 'dsh-sidebar-quote-crop-shade',
          style: {
            position: 'fixed',
            left: `${originLeft}px`,
            top: `${originTop}px`,
            width: `${previewBox ? previewBox.right - originLeft : 0}px`,
            height: `${previewBox ? previewBox.bottom - originTop : 0}px`,
            zIndex: 2147483500,
            cursor: 'crosshair',
            ...NO_DRAG,
            background: SHADE,
          },
          onMouseDown: cropPointerDown,
          onMouseMove: cropPointerMove,
          onMouseUp: () => finishCrop(),
          onContextMenu: (event) => {
            event.preventDefault();
            cancelCrop();
          },
        }, [
          marquee ? h('div', {
            key: 'marquee',
            style: {
              position: 'absolute',
              left: `${marquee.left - originLeft}px`,
              top: `${marquee.top - originTop}px`,
              width: `${marquee.width}px`,
              height: `${marquee.height}px`,
              border: `1.5px solid ${ACCENT_INK}`,
              background: ACCENT_FILL,
              boxSizing: 'border-box',
              pointerEvents: 'none',
            },
          }) : null,
          h('div', {
            key: 'hint',
            style: {
              position: 'absolute',
              left: '50%',
              bottom: '12px',
              transform: 'translateX(-50%)',
              padding: '4px 10px',
              borderRadius: '999px',
              border: `1px solid ${BORDER}`,
              background: SURFACE,
              color: LABEL_2,
              fontSize: '12px',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            },
          }, strings.cropHint),
        ]);
        overlays.push(createPortal ? createPortal(shade, document.body) : shade);
      }

      if (status) {
        const geometry = cardGeometry(status.rect);
        const toast = h('div', {
          key: 'status',
          style: {
            position: 'fixed',
            left: `${geometry.left}px`,
            top: `${geometry.top}px`,
            zIndex: 2147483601,
            pointerEvents: 'none',
            ...NO_DRAG,
            padding: '6px 12px',
            borderRadius: '8px',
            border: `1px solid ${BORDER}`,
            background: SURFACE,
            color: LABEL,
            fontSize: '12.5px',
            lineHeight: 1.3,
            fontFamily: 'inherit',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.24)',
            whiteSpace: 'nowrap',
          },
        }, status.text);
        overlays.push(createPortal
          ? createPortal(toast, document.body)
          : h('div', { style: { position: 'fixed', left: `${geometry.left}px`, top: `${geometry.top}px`, zIndex: 2147483601 } }, toast));
      }

      if (overlays.length === 0) return null;
      return h(React.Fragment, null, overlays);
    }

    // Session-scoped headless bridge: lives in a composer slot only to borrow
    // `inputActions`, which no frame-wide slot exposes.
    function QuoteBridge(props) {
      const actions = props.inputActions;
      const commands = props.commands;
      const strings = props.strings || {};
      const sessionId = props.sessionId;
      React.useEffect(() => {
        if (!actions) return undefined;

        // A framed picture arrives as pixels. The host half writes them to disk
        // first and only then does the passage go into the composer, so what the
        // agent reads already names a file that exists.
        const saveCrop = (crop) => {
          if (!crop || !commands || typeof commands.execute !== 'function' || !sessionId) {
            return Promise.resolve('');
          }
          let line = '';
          try {
            // The crop payload is base64 and numbers only, so it is already a
            // single line: no URI escaping is needed, and none of it can carry
            // the lone surrogates that make encodeURIComponent throw.
            line = `/save-quote-crop ${JSON.stringify({
              dataUrl: crop.dataUrl,
              page: crop.page,
              source: crop.source || '',
              area: crop.start && crop.end ? { start: crop.start, end: crop.end } : null,
            })}`;
          } catch (error) {
            console.error('[sidebar-quote] crop payload was not encodable', error);
            return Promise.resolve('');
          }
          return Promise.resolve(commands.execute(sessionId, line, []))
            .then((result) => {
              const value = result && result.ok ? result.value : null;
              const commandResult = value && value.commandResult ? value.commandResult : null;
              if (!commandResult || commandResult.kind !== 'success') return '';
              const parsed = JSON.parse(commandResult.text);
              return parsed && parsed.path ? String(parsed.path) : '';
            })
            .catch((error) => {
              console.error('[sidebar-quote] crop was not saved', error);
              return '';
            });
        };

        const store = (payload, cropNote) => {
          const baseQuote = String((payload && payload.quote) || '').trim();
          const quote = cropNote ? `${baseQuote} ${cropNote}`.trim() : baseQuote;
          const question = String((payload && payload.question) || '').trim();
          if (!quote) return false;
          try {
            const capture = () => {
              try {
                return typeof actions.captureInsertion === 'function' ? actions.captureInsertion() : null;
              } catch (error) {
                return null;
              }
            };
            // Append as plain text, preserving whatever the draft already holds.
            const insertPlain = (text) => {
              if (typeof actions.insertText !== 'function') return false;
              for (let attempt = 0; attempt < 2; attempt += 1) {
                const span = capture();
                if (!span) return false;
                if (actions.insertText(text, span) !== false) return true;
              }
              return false;
            };
            const draftHasContent = () => {
              const span = capture();
              return Boolean(span && typeof span.start === 'number' && span.start > 0);
            };

            // The quoted passage is stored as an atomic quote node: its text
            // cannot be edited character by character, so an accidental
            // keystroke can never make it differ from the source. Deletion is
            // still possible, but only as one deliberate whole-block action.
            // The question stays ordinary editable text.
            // Each quote and its annotation read as one group: the chip is an
            // inline node, so the annotation goes straight after it on the same
            // line, and only the next group starts on a new line. The submit
            // serializer puts the blockquote on its own paragraph anyway, so the
            // message the model receives keeps quote and annotation apart.
            if (draftHasContent()) insertPlain('\n');

            let inserted = false;
            if (typeof actions.insertQuote === 'function') {
              try {
                inserted = actions.insertQuote(quote) !== false;
              } catch (error) {
                console.error('[sidebar-quote] insertQuote failed', error);
                inserted = false;
              }
            }

            if (inserted) {
              if (question) {
                // The draft revision advances with the quote insertion; capture
                // a fresh insertion point and retry briefly if the editor
                // refuses it.
                let added = false;
                for (let attempt = 0; attempt < 3 && !added; attempt += 1) {
                  const span = capture();
                  if (!span || typeof actions.insertText !== 'function') break;
                  added = actions.insertText(` ${question}`, span) !== false;
                }
                if (!added) console.error('[sidebar-quote] question text was not inserted');
              }
              rememberQuote(sessionId, {
                text: baseQuote,
                source: (payload && payload.source) || '',
                crop: Boolean(cropNote),
              });
              return true;
            }

            // Fallback when the composer refuses a quote node (e.g. a command
            // claim is active): store the block as plain text so nothing is
            // lost, and report it as stored.
            const quoted = quote
              .split('\n')
              .map((line) => (line ? `> ${line}` : '>'))
              .join('\n');
            return insertPlain(`${quoted}${question ? `\n${question}` : ''}`);
          } catch (error) {
            console.error('[sidebar-quote] store failed', error);
            return false;
          }
        };

        const listener = (payload) => {
          const crop = payload && payload.crop;
          if (!crop) return store(payload, '');
          saveCrop(crop).then((path) => {
            store(payload, path ? `· 截图：${path}` : (strings.cropUnavailable || ''));
          });
          return true;
        };

        askListeners.add(listener);
        return () => { askListeners.delete(listener); };
      }, [actions, commands, sessionId]);
      return null;
    }

    // ---- optional prompt optimizer ("little fat fish") --------------------

    function readDraftFromState(state) {
      if (!state || typeof state !== 'object') return '';
      const candidates = [
        state.draft,
        state.projection && state.projection.detectText,
        state.detectText,
        state.text,
      ];
      for (const candidate of candidates) {
        if (typeof candidate === 'string' && candidate.trim()) return candidate;
        if (candidate && typeof candidate.text === 'string' && candidate.text.trim()) return candidate.text;
      }
      return '';
    }

    function readComposerDomText() {
      try {
        const editor = document.querySelector('[contenteditable="true"][data-lexical-editor="true"]')
          || document.querySelector('[contenteditable="true"]');
        return editor ? String(editor.innerText || '') : '';
      } catch (error) {
        return '';
      }
    }

    // Fallback quote discovery for drafts whose snapshot is unavailable: the
    // semantic text carries each atomic quote as Markdown blockquote lines.
    function quotesFromText(text) {
      if (typeof text !== 'string' || text.indexOf('>') < 0) return [];
      const lines = text.split('\n');
      const quotes = [];
      let lineStart = 0;
      let i = 0;
      while (i < lines.length) {
        if (!/^>/.test(lines[i])) {
          lineStart += lines[i].length + 1;
          i += 1;
          continue;
        }
        const start = lineStart;
        const block = [];
        while (i < lines.length && /^>/.test(lines[i])) {
          block.push(lines[i]);
          lineStart += lines[i].length + 1;
          i += 1;
        }
        const formatted = text.slice(start, lineStart - 1);
        if (formatted) {
          quotes.push({
            offset: start,
            length: formatted.length,
            text: block.map((line) => line.replace(/^> ?/, '')).join('\n'),
          });
        }
      }
      return quotes;
    }

    function readDraftSnapshot(state) {
      const draft = state && typeof state === 'object' ? state.draft : undefined;
      if (!draft || typeof draft !== 'object' || typeof draft.text !== 'string') return null;
      const snapshot = {
        text: draft.text,
        references: Array.isArray(draft.references) ? draft.references : [],
      };
      if (Array.isArray(draft.quotes) && draft.quotes.length > 0) snapshot.quotes = draft.quotes;
      return snapshot;
    }

    // ---- Drop a file onto the right sidebar to open it there ---------------
    // The composer already accepts drops (they become `@path` chips), but the
    // document pane renders no drop target of its own: dropping on it does
    // nothing. The Desktop shell exposes `__DSH_HOST_PATHS__` so a dropped File
    // can be turned back into an absolute path, and the sidebar then opens that
    // path exactly as a link click does.
    const SIDEBAR_DROP_ZONE_SELECTOR = '[data-slot^="rightbar"], [data-textpreview-content]';
    const FILE_ADDRESS_PREFIX = 'dsh-resource://file/';

    function encodeAddressSegment(segment) {
      return encodeURIComponent(segment).replace(/%3A/gi, ':');
    }

    // Mirrors `fileAddressFor` from @deepseek-ai/dsh-util-workspace-path: an
    // absolute path outside the workspace root still rides a session address.
    function sessionFileAddress(sessionId, target) {
      const normalized = String(target).replace(/\\/g, '/').replace(/^(?:\.\/)+/, '');
      const encoded = normalized.split('/').map(encodeAddressSegment).join('/');
      return `${FILE_ADDRESS_PREFIX}session/${encodeAddressSegment(sessionId)}/${encoded}`;
    }

    function hostPathFor(file) {
      const bridge = typeof window === 'undefined' ? null : window.__DSH_HOST_PATHS__;
      if (!bridge || typeof bridge.pathFor !== 'function') return '';
      try {
        const resolved = bridge.pathFor(file);
        return typeof resolved === 'string' ? resolved : '';
      } catch (error) {
        return '';
      }
    }

    function sidebarZoneOf(node) {
      const element = elementOf(node);
      return element && element.closest ? element.closest(SIDEBAR_DROP_ZONE_SELECTOR) : null;
    }

    function dropFilesOf(event) {
      const transfer = event ? event.dataTransfer : null;
      if (!transfer || !transfer.files) return [];
      return Array.prototype.slice.call(transfer.files);
    }

    function PromptFish(props) {
      const strings = props.strings;
      const inputActions = props.inputActions;
      const sessionId = props.sessionId;
      const commands = props.commands;
      const commandsReady = Boolean(commands && typeof commands.execute === 'function');

      const useInputHook = typeof props.useInput === 'function' ? props.useInput : () => undefined;
      const inputState = useInputHook((state) => state);

      const [busy, setBusy] = React.useState(false);
      const [progress, setProgress] = React.useState(null);
      const [quotes, setQuotes] = React.useState([]);
      const [settings, setSettings] = React.useState(() => readSettings());
      const settingsRef = React.useRef(settings);
      settingsRef.current = settings;
      const [quotePanel, setQuotePanel] = React.useState(false);
      const [busySince, setBusySince] = React.useState(0);
      const [elapsed, setElapsed] = React.useState(0);
      // Where the reader dragged the working panel to, if anywhere.
      const [workPos, setWorkPos] = React.useState(null);
      const waitRef = React.useRef({ id: 0, cancelled: false });
      const pollStopRef = React.useRef(() => {});
      const runRef = React.useRef(null);
      const [notice, setNotice] = React.useState(null);
      const [undo, setUndo] = React.useState(null);
      // `pending` holds the result of one optimizer round: either the questions
      // that must be answered before a rewrite is possible, or a preview the
      // user has to accept. Nothing is written to the composer while it is set.
      const [pending, setPending] = React.useState(null);
      const [answers, setAnswers] = React.useState({});
      const [panelPos, setPanelPos] = React.useState(null);
      const [dropZone, setDropZone] = React.useState(null);
      const buttonRef = React.useRef(null);
      const dragRef = React.useRef(null);

      const draft = readDraftFromState(inputState);
      const fallback = React.useMemo(
        () => (draft ? '' : readComposerDomText()),
        [draft, inputState],
      );
      const hasContent = Boolean((draft || fallback).trim());

      // Dragging lives on the window so the pointer may leave the header (and
      // even the panel) without the drag sticking. Every move is re-clamped.
      const onDragMove = (event) => {
        const drag = dragRef.current;
        if (!drag) return;
        const native = event || {};
        setPanelPos(clampPanel({
          ...drag.base,
          left: drag.left + ((native.clientX || 0) - drag.pointerX),
          top: drag.top + ((native.clientY || 0) - drag.pointerY),
        }));
      };

      const endDrag = () => {
        if (!dragRef.current) return;
        dragRef.current = null;
        window.removeEventListener('pointermove', onDragMove);
        window.removeEventListener('pointerup', endDrag);
        window.removeEventListener('pointercancel', endDrag);
      };

      React.useEffect(() => () => {
        window.removeEventListener('pointermove', onDragMove);
        window.removeEventListener('pointerup', endDrag);
        window.removeEventListener('pointercancel', endDrag);
      }, []);

      // Closing the panel forgets where it was dragged to, so the next round
      // opens anchored to the button again. Moving between questions and the
      // preview keeps the position, because it is still the same round.
      React.useEffect(() => {
        if (!pending) setPanelPos(null);
      }, [pending]);

      // Undo belongs to one Session and survives this component remounting.
      React.useEffect(() => {
        setUndo(undoBySession.get(sessionId) || null);
      }, [sessionId]);

      // A cleared composer (sent, or emptied by hand) retires the undo offer.
      React.useEffect(() => {
        if (!hasContent && undo) {
          undoBySession.delete(sessionId);
          setUndo(null);
        }
      }, [hasContent, sessionId, undo]);

      React.useEffect(() => {
        if (!notice) return undefined;
        const timer = window.setTimeout(() => setNotice(null), 2600);
        return () => window.clearTimeout(timer);
      }, [notice]);

      const showNotice = (message) => {
        const rect = buttonRef.current ? buttonRef.current.getBoundingClientRect() : null;
        if (rect) {
          setAnchor({
            left: Math.max(12, Math.min(rect.left, window.innerWidth - 280)),
            top: Math.max(12, rect.top - 42),
          });
        }
        setNotice(message);
      };

      // Listening on the window, because the document pane renders no drop
      // target of its own: the region is recognised from the drop target's
      // ancestry instead. Only drops that carry real files are intercepted, so
      // dragging text or a composer token keeps its shipped behaviour.
      const openInSidebar = typeof props.openInSidebar === 'function' ? props.openInSidebar : null;

      React.useEffect(() => {
        if (!sessionId) return undefined;
        if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined;
        const FILE_DRAG = (event) => dropFilesOf(event).length > 0;
        const onDragOver = (event) => {
          if (!FILE_DRAG(event)) return;
          event.preventDefault();
          if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
          // F31: highlight overlay tracks the old sidebar zone when present;
          // otherwise a right-half ghost zone keeps the affordance visible.
          const zone = sidebarZoneOf(event.target) || null;
          const rect = zone
            ? zone.getBoundingClientRect()
            : { left: window.innerWidth * 0.45, top: 12, width: window.innerWidth * 0.55 - 12, height: window.innerHeight - 24 };
          setDropZone({
            left: rect.left + 'px',
            top: rect.top + 'px',
            width: rect.width + 'px',
            height: rect.height + 'px',
          });
        };
        const onDragLeave = (event) => {
          if (FILE_DRAG(event) && event.relatedTarget === null) setDropZone(null);
        };
        const onDrop = (event) => {
          const files = dropFilesOf(event);
          if (files.length === 0) return;
          // F31: accept the drop anywhere in the window (previously gated on a
          // sidebar zone selector that no longer exists in the current GUI).
          event.preventDefault();
          setDropZone(null);
          if (!openInSidebar) {
            showNotice(strings.dropUnavailable);
            return;
          }
          const path = hostPathFor(files[0]);
          if (!path) {
            const envParts = [];
            try { envParts.push('origin=' + window.location.protocol + '//' + window.location.hostname); } catch {}
            try { envParts.push('paths=' + (window.__DSH_HOST_PATHS__ ? 'yes' : 'no')); } catch {}
            try { envParts.push('picker=' + (window.__DSH_DIRECTORY_PICKER__ ? 'yes' : 'no')); } catch {}
            try { envParts.push('boot=' + (window.dshDesktopBoot ? 'yes' : 'no')); } catch {}
            const diag = envParts.join(' ');
            showNotice(strings.dropNoPath + (diag ? ' [' + diag + ']' : ''));
            try { console.warn('[sidebar-quote] drop diagnosis:', diag, files[0] && files[0].name); } catch {}
            return;
          }
          if (!openInSidebar(sessionFileAddress(sessionId, path))) {
            showNotice(strings.dropUnavailable);
          }
        };
        document.addEventListener('dragover', onDragOver, true);
        document.addEventListener('dragleave', onDragLeave, true);
        document.addEventListener('drop', onDrop, true);
        return () => {
          document.removeEventListener('dragover', onDragOver, true);
          document.removeEventListener('dragleave', onDragLeave, true);
          document.removeEventListener('drop', onDrop, true);
        };
      }, [sessionId, openInSidebar, strings]);

      // Split the draft around its atomic quotes: only the user's own text is
      // sent to the optimizer, and the quoted passages are rebuilt locally as
      // read-only nodes afterwards.
      const splitDraft = (snapshot) => {
        const spans = Array.isArray(snapshot.quotes)
          ? [...snapshot.quotes].sort((a, b) => a.offset - b.offset)
          : [];
        const segments = [];
        const quoteTexts = [];
        let cursor = 0;
        for (const quote of spans) {
          segments.push(snapshot.text.slice(cursor, quote.offset));
          quoteTexts.push(typeof quote.text === 'string' ? quote.text : '');
          cursor = quote.offset + quote.length;
        }
        segments.push(snapshot.text.slice(cursor));
        return { spans, segments, quoteTexts };
      };

      // Rebuild the structured draft from the model's rewritten segments plus
      // the untouched quoted passages.
      const composeDraft = (snapshot, spans, segments, parts) => {
        let text = '';
        const quotes = [];
        for (let index = 0; index < segments.length; index += 1) {
          let piece;
          if (segments[index].trim() === '') {
            piece = segments[index];
          } else {
            // Keep the paragraph breaks the original segment had; the model
            // only rewrites the words.
            const leading = (segments[index].match(/^\s*/) || [''])[0];
            const trailing = (segments[index].match(/\s*$/) || [''])[0];
            piece = `${leading}${String(parts[index] || '').trim()}${trailing}`;
          }
          if (index > 0 && piece && !/^\s/.test(piece)) piece = `\n${piece}`;
          text += piece;
          if (index < spans.length) {
            const quote = spans[index];
            const formatted = snapshot.text.slice(quote.offset, quote.offset + quote.length);
            if (!formatted) throw new Error('引用片段无法重建，请稍后重试');
            if (text && !text.endsWith('\n')) text += '\n';
            quotes.push({ text: quote.text, offset: text.length, length: formatted.length });
            text += formatted;
          }
        }
        const structured = { text, references: [] };
        if (quotes.length > 0) structured.quotes = quotes;
        return { structured, text };
      };

      const runOptimize = async (options) => {
        const opts = options || {};
        if (busy) return;
        if (!commands || typeof commands.execute !== 'function') {
          showNotice(strings.fishUnavailable);
          return;
        }
        if (!sessionId) return;

        let snapshot = opts.snapshot || null;
        if (!snapshot) {
          const source = (readDraftFromState(inputState) || readComposerDomText()).trim();
          if (!source) {
            showNotice(strings.fishEmpty);
            return;
          }
          snapshot = readDraftSnapshot(inputState);
          if (!snapshot) snapshot = { text: source, references: [] };
          if (!snapshot.quotes) {
            const parsedQuotes = quotesFromText(snapshot.text);
            if (parsedQuotes.length > 0) snapshot.quotes = parsedQuotes;
          }
        }

        const split = splitDraft(snapshot);
        if (split.segments.every((segment) => !segment.trim())) {
          showNotice(strings.fishEmpty);
          return;
        }

        const runId = newRunId();
        const payload = { segments: split.segments, quotes: split.quoteTexts, runId };
        if (opts.answers && opts.answers.length > 0) payload.answers = opts.answers;
        if (opts.revise) payload.revise = opts.revise;
        // "Just rewrite it" must not turn into a second round of questions.
        if (opts.skipQuestions) payload.clarificationMode = 'proceed';
        if (opts.answers && opts.answers.length > 0) payload.clarificationMode = 'proceed';

        const wait = { id: waitRef.current.id + 1, cancelled: false };
        waitRef.current = wait;
        setBusy(true);
        setBusySince(Date.now());
        setElapsed(0);
        // Progress used to arrive out of band: a polling command asked the host
        // what the run was doing every 300 ms. Every command execution appends
        // a `command/run` + `command/done` pair to the transcript, so that poll
        // buried the conversation under dozens of `>- optimize-progress` lines.
        // The panel now reports local elapsed time only; the single
        // `/optimize-prompt` call below still awaits the finished answer and
        // never logs anything the reader has to scroll past.
        setProgress(null);
        pollStopRef.current = () => {};
        try {
          // JSON.stringify escapes every newline into the two characters `\n`,
          // so the payload is already a single line and needs no extra
          // encoding. (Percent-encoding it here would also throw on a lone
          // surrogate, which a bad paste can leave in the draft.)
          const line = `/optimize-prompt ${JSON.stringify(payload)}`;
          const result = await commands.execute(sessionId, line, []);
          // The user may have given up while the model was still thinking:
          // drop the answer instead of surprising them with a panel they no
          // longer expect.
          if (waitRef.current !== wait || wait.cancelled) return;
          if (!result || !result.ok) {
            throw new Error((result && result.error && result.error.message) || '调用优化命令失败');
          }
          const execution = result.value;
          if (!execution) throw new Error('优化命令未注册');
          const commandResult = execution.result;
          if (!commandResult || commandResult.kind !== 'success') {
            throw new Error((commandResult && commandResult.text) || '优化失败');
          }
          let data;
          try {
            data = JSON.parse(String(commandResult.text || ''));
          } catch (error) {
            throw new Error('模型返回的格式无法识别，请重试');
          }

          const questions = Array.isArray(data.questions) ? data.questions : [];
          if (data.needsInput || (data.decision === 'ask' && questions.length > 0 && !opts.answers)) {
            setAnswers({});
            setPending({
              kind: 'questions',
              questions,
              reason: data.reason || '',
              snapshot,
              answers: opts.answers || [],
            });
            return;
          }

          const parts = Array.isArray(data.parts) ? data.parts : null;
          if (!parts || parts.length !== split.segments.length || !parts.every((part) => typeof part === 'string')) {
            throw new Error('模型返回的格式无法识别，请重试');
          }
          if (data.unchanged) {
            setPending(null);
            showNotice(strings.fishNoGap);
            return;
          }
          const composed = composeDraft(snapshot, split.spans, split.segments, parts);
          setPending({
            kind: 'preview',
            composed,
            parts,
            changes: Array.isArray(data.changes) ? data.changes : [],
            gaps: Array.isArray(data.gaps) ? data.gaps : [],
            warning: data.warning || '',
            snapshot,
            answers: opts.answers || [],
          });
        } catch (error) {
          showNotice(translateFailure(error && error.message));
        } finally {
          setProgress(null);
          setBusy(false);
        }
      };

      // The command channel has no cancel token, so "cancel" can only mean:
      // stop waiting, ignore whatever comes back, and free the button now.
      const cancelWait = () => {
        waitRef.current = { ...waitRef.current, cancelled: true };
        pollStopRef.current();
        setProgress(null);
        setBusy(false);
        showNotice(strings.fishCancelled);
      };

      // Raw provider errors read like `400: {"code":...}`; say what happened
      // and what to do instead of dumping the envelope on the user.
      const translateFailure = (message) => {
        const raw = String(message || '');
        if (/developer is not one of|supportsDeveloperRole/iu.test(raw)) return strings.errSystemRole;
        if (/\b(?:400|401|403|404|429|5\d\d)\b/u.test(raw)) return strings.errGateway + raw;
        if (/aborted|已取消/u.test(raw)) return strings.errAborted;
        if (/timeout|超时|ETIMEDOUT|ECONNRESET|fetch failed/iu.test(raw)) return strings.errNetwork;
        return raw || strings.fishFailed;
      };

      const copyPending = () => {
        if (!pending || pending.kind !== 'preview') return;
        const payload = pending.parts.filter((part) => part.trim()).join('\n\n');
        const fallback = () => {
          try {
            const area = document.createElement('textarea');
            area.value = payload;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            const ok = typeof document.execCommand === 'function' && document.execCommand('copy');
            document.body.removeChild(area);
            showNotice(ok ? strings.fishCopied : strings.fishCopyFailed);
          } catch (error) {
            showNotice(strings.fishCopyFailed);
          }
        };
        const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : null;
        if (clipboard && typeof clipboard.writeText === 'function') {
          clipboard.writeText(payload).then(() => showNotice(strings.fishCopied)).catch(fallback);
          return;
        }
        fallback();
      };

      runRef.current = runOptimize;

      React.useEffect(() => {
        const sync = () => setSettings(readSettings());
        if (typeof window !== 'undefined' && window && typeof window.addEventListener === 'function') {
          window.addEventListener(SETTINGS_EVENT, sync);
        }
        return () => {
          if (typeof window !== 'undefined' && window && typeof window.removeEventListener === 'function') {
            window.removeEventListener(SETTINGS_EVENT, sync);
          }
        };
      }, []);

      React.useEffect(() => {
        if (!sessionId) return undefined;
        setQuotes(quotesFor(sessionId));
        const watcher = (list) => setQuotes(list.slice());
        quoteWatchers.add(watcher);
        return () => quoteWatchers.delete(watcher);
      }, [sessionId]);

      React.useEffect(() => {
        if (!busy) return undefined;
        const timer = window.setInterval(() => {
          setElapsed(Math.round((Date.now() - busySince) / 1000));
        }, 500);
        return () => window.clearInterval(timer);
      }, [busy, busySince]);

      React.useEffect(() => {
        if (typeof document === 'undefined' || !document.addEventListener) return undefined;
        const onKey = (event) => {
          if (!settingsRef.current.shortcut) return;
          if (!event.altKey || event.ctrlKey || event.metaKey) return;
          if (String(event.key || '').toLowerCase() !== 'o') return;
          const target = event.target;
          const tag = target && target.tagName ? String(target.tagName).toLowerCase() : '';
          if (tag === 'input' || tag === 'textarea') return;
          event.preventDefault();
          if (runRef.current) runRef.current({ skipQuestions: settingsRef.current.clarify === 'proceed' });
        };
        document.addEventListener('keydown', onKey, true);
        return () => document.removeEventListener('keydown', onKey, true);
      }, []);

      // Nothing reaches the composer until the preview is accepted: a rewrite
      // the user cannot inspect is a rewrite they cannot refuse.
      const applyPending = () => {
        if (!pending || pending.kind !== 'preview') return;
        if (!inputActions || typeof inputActions.setDraft !== 'function') {
          showNotice(strings.unavailable);
          return;
        }
        inputActions.setDraft(pending.composed.structured);
        const optimized = pending.parts.filter((part) => part.trim()).join('\n\n');
        undoBySession.set(sessionId, { original: pending.snapshot, optimized });
        setUndo({ original: pending.snapshot, optimized });
        setPending(null);
        showNotice(strings.fishDone);
      };

      // `instruction` is the protocol id the Host validates ('specific' or
      // 'shorter'), not the sentence shown to the user: the Host owns the
      // wording of the revision hint so both halves cannot drift apart.
      const refine = (instruction) => {
        if (!pending || pending.kind !== 'preview') return;
        const optimized = pending.parts.filter((part) => part.trim()).join('\n\n');
        runOptimize({
          snapshot: pending.snapshot,
          answers: pending.answers,
          revise: { instruction, text: optimized },
        });
      };

      // Collect the questions the user actually answered, and re-run with those
      // answers as confirmed facts — never as content the model may invent.
      const continueWithAnswers = () => {
        if (!pending || pending.kind !== 'questions') return;
        const collected = pending.questions
          .map((question, index) => ({ q: String(question.q || ''), a: String(answers[index] || '').trim() }))
          .filter((entry) => entry.a)
          .map((entry) => ({ q: entry.q, a: entry.a }));
        if (collected.length === 0) {
          showNotice(strings.fishNeedAnswer);
          return;
        }
        const merged = [...(pending.answers || []), ...collected];
        runOptimize({ snapshot: pending.snapshot, answers: merged });
      };

      const revert = () => {
        const entry = undoBySession.get(sessionId);
        if (!entry) return;
        if (!inputActions || typeof inputActions.setDraft !== 'function') {
          showNotice(strings.unavailable);
          return;
        }
        inputActions.setDraft(entry.original);
        undoBySession.delete(sessionId);
        setUndo(null);
        showNotice(strings.undoDone);
      };

      const title = busy ? strings.fishBusy : strings.fishTitle;
      const disabled = busy || !commandsReady;

      const fish = h('img', {
        src: AVATAR_DATA_URL,
        width: 22,
        height: 22,
        alt: '',
        'aria-hidden': true,
        className: 'dsh-fish-shape',
        style: { display: 'block', borderRadius: '50%' },
      });

      const avatarButton = h('button', {
        key: 'button',
        ref: buttonRef,
        type: 'button',
        className: busy ? 'dsh-fish-busy' : undefined,
        title,
        'aria-label': title,
        disabled,
        onClick: (event) => {
          event.preventDefault();
          event.stopPropagation();
          runOptimize({ skipQuestions: settingsRef.current.clarify === 'proceed' });
        },
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '26px',
          height: '26px',
          padding: 0,
          border: 'none',
          borderRadius: '7px',
          background: 'transparent',
          cursor: disabled ? 'default' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          flex: 'none',
        },
      }, fish);

      // Appears only while an optimization can be reverted. Clicking restores
      // the exact draft that was sent to the optimizer.
      const undoButton = undo ? h('button', {
        key: 'undo',
        type: 'button',
        title: strings.undoTitle,
        'aria-label': strings.undoTitle,
        onClick: (event) => {
          event.preventDefault();
          event.stopPropagation();
          revert();
        },
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '20px',
          height: '20px',
          padding: 0,
          marginRight: '2px',
          border: 'none',
          borderRadius: '6px',
          background: 'transparent',
          color: LABEL_2,
          fontSize: '14px',
          lineHeight: 1,
          fontFamily: 'inherit',
          cursor: 'pointer',
          flex: 'none',
        },
      }, '↩') : null;

      // The result panel never touches the composer: it either asks for the few
      // facts the model cannot guess, or shows the rewrite for approval.
      //
      // The panel is draggable, so its position is explicit state, and every
      // coordinate is clamped: whatever the user does, the header and the action
      // row stay on screen.
      const panelGeometry = () => {
        const viewportWidth = window.innerWidth || 1024;
        const viewportHeight = window.innerHeight || 768;
        const width = Math.min(430, Math.max(280, viewportWidth - 24));
        const maxHeight = Math.max(220, Math.min(620, viewportHeight - 24));
        return { width, maxHeight, viewportWidth, viewportHeight };
      };

      // Floating notices and the working panel have no selection to anchor to.
      // They used to inherit `anchor` (which stays at 0,0 until a selection
      // exists), so they piled up in the top-left corner on top of the DSH
      // mark. Centre them on the window instead.
      const floatingSpot = (width, height, ratio) => {
        const viewportWidth = window.innerWidth || 1024;
        const viewportHeight = window.innerHeight || 768;
        const share = typeof ratio === 'number' ? ratio : 0.42;
        return {
          left: `${Math.max(12, Math.round((viewportWidth - width) / 2))}px`,
          top: `${Math.max(12, Math.round(viewportHeight * share - height / 2))}px`,
        };
      };

      // Dragging needs numbers, not "123px" strings.
      const spotNumbers = (width, height, ratio) => {
        const spot = floatingSpot(width, height, ratio);
        return { left: parseInt(spot.left, 10) || 12, top: parseInt(spot.top, 10) || 12 };
      };

      const clampSpot = (left, top, width, height) => {
        const viewportWidth = window.innerWidth || 1024;
        const viewportHeight = window.innerHeight || 768;
        return {
          left: Math.max(8, Math.min(Math.round(left), viewportWidth - width - 8)),
          top: Math.max(8, Math.min(Math.round(top), viewportHeight - height - 8)),
        };
      };

      const clampPanel = (candidate) => {
        const geometry = panelGeometry();
        const width = candidate.width || geometry.width;
        return {
          width,
          maxHeight: candidate.maxHeight || geometry.maxHeight,
          left: Math.max(8, Math.min(candidate.left, geometry.viewportWidth - width - 8)),
          top: Math.max(8, Math.min(candidate.top, geometry.viewportHeight - 48)),
        };
      };

      const defaultPanelPosition = () => {
        const geometry = panelGeometry();
        const rect = buttonRef.current ? buttonRef.current.getBoundingClientRect() : null;
        const gap = 10;
        const left = rect ? rect.right - geometry.width : geometry.viewportWidth - geometry.width - 16;
        const top = rect ? rect.top - gap - geometry.maxHeight : 12;
        return clampPanel({ left, top, width: geometry.width, maxHeight: geometry.maxHeight });
      };

      const panelPosition = panelPos || defaultPanelPosition();
      const panelStyle = {
        ...PANEL_STYLE,
        left: `${panelPosition.left}px`,
        top: `${panelPosition.top}px`,
        width: `${panelPosition.width}px`,
        maxHeight: `${panelPosition.maxHeight}px`,
      };

      const startDrag = (event) => {
        const native = event || {};
        if (native.button !== undefined && native.button !== 0) return;
        const origin = panelPos || defaultPanelPosition();
        dragRef.current = {
          pointerX: native.clientX || 0,
          pointerY: native.clientY || 0,
          left: origin.left,
          top: origin.top,
          base: origin,
        };
        setPanelPos(origin);
        window.addEventListener('pointermove', onDragMove);
        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
        if (typeof native.preventDefault === 'function') native.preventDefault();
      };

      const panelHeader = (label, onClose) => h('div', {
        key: 'header',
        style: PANEL_HEADER_STYLE,
        onPointerDown: startDrag,
        title: strings.fishDragHint,
      }, [
        h('span', { key: 'label', style: { minWidth: 0 } }, label),
        h('span', {
          key: 'grip',
          'aria-hidden': true,
          style: { color: LABEL_2, fontSize: '12px', flex: 'none' },
        }, '⠿'),
        h('button', {
          key: 'close',
          type: 'button',
          'aria-label': strings.cancel,
          title: strings.cancel,
          onClick: () => (typeof onClose === 'function' ? onClose() : setPending(null)),
          onPointerDown: (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
          },
          style: PANEL_CLOSE_STYLE,
        }, '×'),
      ]);

      const panelRow = (buttons) => h('div', { key: 'row', style: PANEL_ROW_STYLE }, buttons);

      // Escape is the escape hatch people reach for; both dialogs honour it.
      React.useEffect(() => {
        if (!pending && !quotePanel) return undefined;
        if (typeof document === 'undefined' || !document || typeof document.addEventListener !== 'function') return undefined;
        const onKey = (event) => {
          if (!event || event.key !== 'Escape') return;
          const native = event.nativeEvent || {};
          if (native.isComposing || event.keyCode === 229) return;
          if (event.preventDefault) event.preventDefault();
          event.stopPropagation();
          if (pending) setPending(null);
          setQuotePanel(false);
        };
        document.addEventListener('keydown', onKey, true);
        return () => { document.removeEventListener('keydown', onKey, true); };
      }, [pending, quotePanel]);

      const questionInput = (index) => h('input', {
        key: 'answer',
        type: 'text',
        value: answers[index] || '',
        placeholder: strings.fishAnswerPlaceholder,
        onChange: (event) => {
          const value = event.target.value;
          setAnswers((previous) => ({ ...previous, [index]: value }));
        },
        onKeyDown: (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            continueWithAnswers();
          }
        },
        style: {
          width: '100%',
          boxSizing: 'border-box',
          padding: '5px 8px',
          borderRadius: '6px',
          border: `1px solid ${BORDER}`,
          background: BG_BASE,
          color: LABEL,
          fontSize: '12.5px',
          fontFamily: 'inherit',
          outline: 'none',
        },
      });

      // Long rounds spend tens of seconds in the model with nothing on screen.
      // A counter plus a way out is the difference between "working" and "hung".
      // The panel used to be pinned to one guessed spot, which was wrong for
      // every layout but one. It now starts centred and can be dragged anywhere
      // inside the window; button clicks are exempt so "cancel" still works.
      const WORK_PANEL_SIZE = { width: 340, height: 132 };
      const grabWorkPanel = (event) => {
        if (!event || typeof event.clientX !== 'number' || typeof event.clientY !== 'number') return;
        const target = event.target;
        const tagName = target && target.tagName ? String(target.tagName).toUpperCase() : '';
        if (tagName === 'BUTTON' || tagName === 'INPUT' || tagName === 'A') return;
        if (typeof window.addEventListener !== 'function') return;
        const base = workPos || spotNumbers(WORK_PANEL_SIZE.width, WORK_PANEL_SIZE.height);
        const startX = event.clientX;
        const startY = event.clientY;
        let moved = false;
        const move = (moveEvent) => {
          if (!moveEvent || typeof moveEvent.clientX !== 'number') return;
          const dx = moveEvent.clientX - startX;
          const dy = moveEvent.clientY - startY;
          // A tiny wobble is a click, not a drag.
          if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
          moved = true;
          setWorkPos(clampSpot(base.left + dx, base.top + dy, WORK_PANEL_SIZE.width, WORK_PANEL_SIZE.height));
        };
        const stop = () => {
          if (typeof window.removeEventListener === 'function') {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
          }
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', stop);
      };

      const workingPanel = busy && !pending && createPortal
        ? createPortal(h('div', {
          onPointerDown: grabWorkPanel,
          style: {
            ...CARD_STYLE,
            ...(workPos
              ? { left: `${workPos.left}px`, top: `${workPos.top}px` }
              : floatingSpot(340, 132)),
            maxWidth: '340px',
            zIndex: 2147483602,
            cursor: 'grab',
            touchAction: 'none',
            userSelect: 'none',
          },
        }, [
          h('div', { key: 'line', style: { display: 'flex', alignItems: 'center', gap: '10px' } }, [
            h('span', { key: 'text', style: { fontSize: '12.5px', color: LABEL } },
              `${phaseLabel(strings, progress && progress.phase)} · ${elapsed}s`),
            h('button', {
              key: 'stop',
              type: 'button',
              onClick: cancelWait,
              style: buttonStyle(false),
            }, strings.cancel),
          ]),
          progress && progress.chars > 0
            ? h('div', { key: 'count', style: { fontSize: '11px', color: LABEL_2, marginTop: '4px' } },
              `${strings.fishChars} ${progress.chars}`)
            : null,
          progress && progress.tail
            ? h('div', {
              key: 'tail',
              style: {
                marginTop: '6px',
                maxHeight: '76px',
                overflow: 'hidden',
                fontSize: '11px',
                lineHeight: 1.4,
                color: LABEL_2,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                borderLeft: `2px solid ${BORDER}`,
                paddingLeft: '6px',
              },
            }, progress.tail.slice(-240))
            : null,
          h('div', { key: 'hint', style: { fontSize: '11px', color: LABEL_2, lineHeight: 1.45 } }, strings.fishWorkingHint),
        ]), document.body)
        : null;

      // The composer shows quote chips but not where they came from. This list
      // restores the source line and can walk back to the passage.
      const quotesPanel = quotePanel && quotes.length > 0
        ? createPortal(h('div', { style: panelStyle }, [
          panelHeader(strings.fishQuotesTitle, () => setQuotePanel(false)),
          h('div', { key: 'body', style: PANEL_BODY_STYLE }, quotes.map((item, index) => h('div', {
            key: 'quote' + index,
            style: { ...PANEL_ROW_STYLE, flexDirection: 'column', alignItems: 'stretch', gap: '4px' },
          }, [
            h('div', {
              key: 'text',
              style: { fontSize: '12px', color: LABEL, lineHeight: 1.45, whiteSpace: 'pre-wrap' },
            }, item.text.length > 160 ? item.text.slice(0, 160) + '…' : item.text),
            h('div', { key: 'meta', style: { display: 'flex', alignItems: 'center', gap: '8px' } }, [
              h('span', { key: 'source', style: { ...META_LABEL_STYLE, margin: 0, flex: '1 1 auto' } },
                item.source || strings.fishQuoteNoSource),
              h('button', {
                key: 'jump',
                type: 'button',
                onClick: () => {
                  if (!jumpToQuote(item.text)) showNotice(strings.fishJumpFailed);
                },
                style: buttonStyle(false),
              }, strings.fishJump),
            ]),
          ]))),
          panelRow([
            h('button', {
              key: 'close',
              type: 'button',
              onClick: () => setQuotePanel(false),
              style: buttonStyle(false),
            }, strings.cancel),
          ]),
        ]), document.body)
        : null;

      const questionsPanel = pending && pending.kind === 'questions'
        ? createPortal(h('div', { style: panelStyle }, [
          panelHeader(strings.fishAskTitle),
          h('div', { key: 'body', style: PANEL_BODY_STYLE }, [
            pending.reason
              ? h('div', { key: 'reason', style: META_LABEL_STYLE }, pending.reason)
              : null,
            ...pending.questions.map((question, index) => h('div', {
              key: `q${index}`,
              style: { display: 'flex', flexDirection: 'column', gap: '4px' },
            }, [
              h('div', { key: 'q', style: { fontSize: '12.5px', lineHeight: 1.5 } }, `${index + 1}. ${question.q}`),
              question.why ? h('div', { key: 'why', style: META_LABEL_STYLE }, question.why) : null,
              Array.isArray(question.options) && question.options.length > 0
                ? h('div', { key: 'opts', style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } },
                  question.options.map((option, optionIndex) => h('button', {
                    key: `o${optionIndex}`,
                    type: 'button',
                    onClick: () => setAnswers((previous) => ({ ...previous, [index]: option })),
                    style: buttonStyle(false),
                  }, option)))
                : null,
              questionInput(index),
            ])),
          ]),
          panelRow([
            h('button', {
              key: 'cancel',
              type: 'button',
              onClick: () => setPending(null),
              style: buttonStyle(false),
            }, strings.cancel),
            h('button', {
              key: 'skip',
              type: 'button',
              title: strings.fishSkipHint,
              onClick: () => runOptimize({ snapshot: pending.snapshot, answers: pending.answers, skipQuestions: true }),
              style: buttonStyle(false),
            }, strings.fishSkip),
            h('button', {
              key: 'go',
              type: 'button',
              onClick: continueWithAnswers,
              style: buttonStyle(true),
            }, strings.fishContinue),
          ]),
        ]), document.body)
        : null;

      const previewPanel = pending && pending.kind === 'preview'
        ? createPortal(h('div', { style: panelStyle }, [
          panelHeader(strings.fishPreviewTitle),
          h('div', { key: 'body', style: PANEL_BODY_STYLE }, [
            h('div', { key: 'text', style: PREVIEW_TEXT_STYLE }, pending.composed.text),
            pending.changes.length > 0
              ? h('div', { key: 'changes', style: META_LABEL_STYLE }, [
                h('div', { key: 'label', style: { fontWeight: 600 } }, strings.fishChangesTitle),
                ...pending.changes.map((change, index) => h('div', {
                  key: `c${index}`,
                }, `· ${String(change.summary || change.id || '')}`)),
              ])
              : null,
            pending.warning
              ? h('div', { key: 'warning', style: { ...META_LABEL_STYLE, color: BRAND } }, pending.warning)
              : null,
          ]),
          panelRow([
            h('button', {
              key: 'copy',
              type: 'button',
              onClick: copyPending,
              style: buttonStyle(false),
            }, strings.fishCopy),
            h('button', {
              key: 'again',
              type: 'button',
              onClick: () => refine('again'),
              style: buttonStyle(false),
            }, strings.fishAgain),
            h('button', {
              key: 'shorter',
              type: 'button',
              onClick: () => refine('shorter'),
              style: buttonStyle(false),
            }, strings.fishShorter),
            h('button', {
              key: 'concrete',
              type: 'button',
              onClick: () => refine('specific'),
              style: buttonStyle(false),
            }, strings.fishConcrete),
            h('button', {
              key: 'cancel',
              type: 'button',
              onClick: () => setPending(null),
              style: buttonStyle(false),
            }, strings.cancel),
            h('button', {
              key: 'accept',
              type: 'button',
              onClick: applyPending,
              style: buttonStyle(true),
            }, strings.fishAccept),
          ]),
        ]), document.body)
        : null;

      const dropOverlay = dropZone && createPortal
        ? createPortal(h('div', {
          key: 'drop-zone',
          className: 'dsh-sidebar-quote-drop-zone',
          style: {
            position: 'fixed',
            left: dropZone.left,
            top: dropZone.top,
            width: dropZone.width,
            height: dropZone.height,
            zIndex: 2147483600,
            pointerEvents: 'none',
            ...NO_DRAG,
            border: `2px dashed ${ACCENT_INK}`,
            borderRadius: '10px',
            background: FILL_SUBTLE,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: LABEL,
            fontSize: '13px',
            fontWeight: 600,
            fontFamily: 'inherit',
          },
        }, strings.dropHint), document.body)
        : null;

      const node = h(React.Fragment, null, [
        h('style', { key: 'style' }, '@keyframes dsh-fish-sway{0%,100%{transform:translateX(-2px) rotate(-6deg)}50%{transform:translateX(2px) rotate(6deg)}}.dsh-fish-busy .dsh-fish-shape{animation:dsh-fish-sway 1.9s ease-in-out infinite;transform-origin:50% 62%}'),
        h('div', {
          key: 'wrap',
          style: { display: 'inline-flex', alignItems: 'center', gap: '1px', flex: 'none' },
        }, [
          quotes.length > 0
            ? h('button', {
              key: 'quotes',
              type: 'button',
              title: strings.fishQuotesTitle,
              className: 'dsh-sidebar-quote-quotes',
              onClick: (event) => {
                event.preventDefault();
                event.stopPropagation();
                setQuotePanel((open) => !open);
              },
              style: {
                ...NO_DRAG,
                display: 'inline-flex',
                alignItems: 'center',
                height: '20px',
                padding: '0 6px',
                marginRight: '2px',
                border: `1px solid ${BORDER}`,
                borderRadius: '999px',
                background: SURFACE,
                color: LABEL_2,
                fontSize: '11px',
                lineHeight: 1,
                cursor: 'pointer',
                fontFamily: 'inherit',
              },
            }, `${strings.fishQuotes} ${quotes.length}`)
            : null,
          avatarButton,
          undoButton,
        ].filter(Boolean)),
        notice ? (createPortal
          ? createPortal(h('div', {
            key: 'notice',
            style: {
              position: 'fixed',
              ...floatingSpot(280, 36, 0.88),
              zIndex: 2147483601,
              pointerEvents: 'none',
              ...NO_DRAG,
              maxWidth: '280px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: `1px solid ${BORDER}`,
              background: SURFACE,
              color: LABEL,
              fontSize: '12.5px',
              lineHeight: 1.3,
              fontFamily: 'inherit',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.24)',
            },
          }, notice), document.body)
          : null) : null,
        quotesPanel,
        workingPanel,
        questionsPanel,
        previewPanel,
        dropOverlay,
      ]);

      return node;
    }

    function applyInner(ctx) {
      try { ensureThemeStyle(); } catch (error) { console.error('[sidebar-quote] theme style failed', error); }
      const strings = {
        quote: '引用并提问',
        placeholder: '想问什么？Enter 存入输入框，Shift+Enter 换行',
        send: '存入输入框',
        cancel: '取消',
        stored: '已存入输入框 ✓',
        storedTrimmed: '已存入输入框 ✓（超出上限的部分已截掉）',
        unavailable: '输入框当前不可用，请稍后重试',
        fishTitle: '优化提示词（可选）',
        fishBusy: '正在优化…',
        fishWorking: '正在优化',
        fishPhasePlan: '正在找缺口',
        fishPhaseRewrite: '正在改写',
        fishChars: '已生成',
        setTitle: '引用与提示词优化',
        setShortcut: '用 Alt+O 直接优化',
        setShortcutHint: '关掉之后只有点输入框旁的小鲸鱼才会开始，避免误触',
        setClarify: '缺信息时先问我',
        setClarifyHint: '问过再改写，结果更准；选「直接写」就先按现有信息改，事后再让你确认',
        setClarifyAsk: '先问我',
        setClarifyProceed: '直接写',
        setTint: '把对话里的「引用文本」按钮也染成主题色',
        setTintHint: '那个按钮是 DSH 自带的控件，默认浅灰底在白底上不太显眼；关掉就保持原样',
        setNote: '这些偏好只存在这台机器的这个窗口里，不会同步到别的设备。',
        verTitle: '检查更新',
        verCheck: '检查',
        verChecking: '检查中…',
        verNew: '有新版本 {remote}（本地 {local}），到 GitHub Releases 下载后手动更新。',
        verUpToDate: '已是最新（{remote}）。',
        verFail: '检查失败：{msg}',
        verNoRelease: '仓库 {repo} 还没有发布（GitHub repo 尚未初始化或无 release）',
        fishAgain: '换个写法',
        fishQuotes: '引用',
        fishQuotesTitle: '这条草稿里的引用',
        fishQuoteNoSource: '（没有记录来源文件）',
        fishJump: '跳回原文',
        fishJumpFailed: '没能在当前打开的文档里找到这段原文（可能已经切换到别的文件）',
        fishWorkingHint: '先找缺口再改写，通常十几秒到一分钟；不想等可以点取消，结果会被丢弃',
        fishCancelled: '已取消等待（模型仍会跑完，结果丢弃）',
        fishCopy: '复制改写',
        fishCopied: '改写已复制 ✓',
        fishCopyFailed: '复制失败，请手动选中文本复制',
        errSystemRole: '当前模型不接受 system 角色（网关限制），自动重试后仍失败；请换一个模型再试',
        errGateway: '模型网关返回错误：',
        errNetwork: '网络或网关中断，请稍后重试',
        fishDone: '已替换为优化后的提示词（引用仍保持只读，点 ↩ 可撤销）',
        fishDonePlain: '已替换为优化后的提示词（引用片段未能保持只读，已按纯文本写入）',
        undoTitle: '撤销优化，恢复我原来写的',
        undoDone: '已恢复你原来的草稿',
        fishEmpty: '先写点内容再优化',
        fishFailed: '优化失败',
        fishUnavailable: 'Host 未就绪，暂时无法优化',
        fishAskTitle: '先确认几件事，否则只能替你编',
        fishAnswerPlaceholder: '在这里回答；留空就是放弃这一问',
        fishContinue: '带着回答去改写',
        fishSkip: '别问了，直接写',
        fishSkipHint: '模型会明确标注哪些是它补的，你可以在预览里改',
        fishNeedAnswer: '至少回答一个问题，或者点「别问了，直接写」',
        fishPreviewTitle: '改写结果（确认后才会写入输入框）',
        fishChangesTitle: '这次改了什么 / 补了哪些缺口',
        fishShorter: '再短一点',
        fishConcrete: '再具体一点',
        fishAccept: '写入输入框',
        fishNoGap: '这份草稿已经够清楚了，模型认为没有值得补的缺口（不是失败，是没改动）',
        fishDragHint: '拖动标题栏可以移动这个窗口',
        cropPill: '框选图片',
        cropHint: '在页面上拖出一个方框，圈住要改的那张图片',
        cropFailed: '这块区域取不到图像（页面可能还没渲染完），请再框一次',
        cropUnavailable: '（截图没能保存，请按上面的页码与区域定位）',
        cropTooSmall: '框太小了，请把要改的那张图片整个圈进去再松手',
        cropNoPage: '没框到页面上（框落在页面外或页间空隙），请把框画在页面里',
        dropHint: '松开即可在侧栏打开',
        dropNoPath: '这次拖拽没有带真实路径（只有桌面应用能给），请用侧栏的打开按钮',
        dropUnavailable: '侧栏打开功能不可用，暂时打不开这个文件',
        revTitle: 'PPT 审阅',
        revEmpty: '还没有渲染产物。跑一次「做 PPT / 改 PPT」，渲染页会在这里逐张出现',
        revStale: '清单读取失败，稍后重试',
        revDeck: '当前 deck',
        revSave: '保存批注给 skill',
        revSaved: '批注已保存 ✓',
        revSaveFail: '保存失败：',
        revPages: '页',
        revVerdictKeep: '保留',
        revVerdictFix: '要改',
        revVerdictDelete: '删',
        revVerdictQuestion: '存疑',
        revCommentHint: '给这一页写批注（可选）：哪里不对、想改成什么样',
        revWatch: '每 1.5 秒自动刷新，渲染页会逐张出现',
        revUndo: '撤销',
        revRedo: '重做',
        revBoxMode: '框选',
        revBoxModeOn: '框选中：在大图上按住拖一个框，松开即引用该区域',
        revBoxHint: '拖拽画框，松开完成引用',
        revBoxQuote: '引用此区域',
        revBoxClear: '清除框选',
        revBoxDone: '已引用该区域，批注会带上位置信息',
revBuilding: '正在生成 PPT…（第 {done}/{total} 页）',
revBuildingPage: '第 {no} 页 · {label}',
revBuildingHint: '构建中：页面生成后会逐张出现，导出 PNG 前先看结构',
      };
      const locale = ctx.locale || ctx.get('locale');
      if (locale && typeof locale.bind === 'function') {
        try {
          if (typeof locale.register === 'function') {
            locale.register('sidebar-quote', 'zh', {
              quote: strings.quote,
              placeholder: strings.placeholder,
              send: strings.send,
              cancel: strings.cancel,
              stored: strings.stored,
              storedTrimmed: strings.storedTrimmed,
              unavailable: strings.unavailable,
              fishTitle: strings.fishTitle,
              fishBusy: strings.fishBusy,
              fishWorking: strings.fishWorking,
              fishPhasePlan: strings.fishPhasePlan,
              fishPhaseRewrite: strings.fishPhaseRewrite,
              fishChars: strings.fishChars,
              setTitle: strings.setTitle,
              setShortcut: strings.setShortcut,
              setShortcutHint: strings.setShortcutHint,
              setClarify: strings.setClarify,
              setClarifyHint: strings.setClarifyHint,
              setClarifyAsk: strings.setClarifyAsk,
              setClarifyProceed: strings.setClarifyProceed,
              setTint: strings.setTint,
              setTintHint: strings.setTintHint,
              setTint: strings.setTint,
              setTintHint: strings.setTintHint,
              setNote: strings.setNote,
              verTitle: strings.verTitle,
              verCheck: strings.verCheck,
              verChecking: strings.verChecking,
              verNew: strings.verNew,
              verUpToDate: strings.verUpToDate,
              verFail: strings.verFail,
              verNoRelease: strings.verNoRelease,
              fishAgain: strings.fishAgain,
              fishQuotes: strings.fishQuotes,
              fishQuotesTitle: strings.fishQuotesTitle,
              fishQuoteNoSource: strings.fishQuoteNoSource,
              fishJump: strings.fishJump,
              fishJumpFailed: strings.fishJumpFailed,
              fishWorkingHint: strings.fishWorkingHint,
              fishCancelled: strings.fishCancelled,
              fishCopy: strings.fishCopy,
              fishCopied: strings.fishCopied,
              fishCopyFailed: strings.fishCopyFailed,
              errSystemRole: strings.errSystemRole,
              errGateway: strings.errGateway,
              errNetwork: strings.errNetwork,
              fishDone: strings.fishDone,
              fishDonePlain: strings.fishDonePlain,
              undoTitle: strings.undoTitle,
              undoDone: strings.undoDone,
              fishEmpty: strings.fishEmpty,
              fishFailed: strings.fishFailed,
              fishUnavailable: strings.fishUnavailable,
              fishAskTitle: strings.fishAskTitle,
              fishAnswerPlaceholder: strings.fishAnswerPlaceholder,
              fishContinue: strings.fishContinue,
              fishSkip: strings.fishSkip,
              fishSkipHint: strings.fishSkipHint,
              fishNeedAnswer: strings.fishNeedAnswer,
              fishPreviewTitle: strings.fishPreviewTitle,
              fishChangesTitle: strings.fishChangesTitle,
              fishShorter: strings.fishShorter,
              fishConcrete: strings.fishConcrete,
              fishAccept: strings.fishAccept,
              fishNoGap: strings.fishNoGap,
              fishDragHint: strings.fishDragHint,
              cropPill: strings.cropPill,
              cropHint: strings.cropHint,
              cropFailed: strings.cropFailed,
              cropUnavailable: strings.cropUnavailable,
              cropTooSmall: strings.cropTooSmall,
              cropNoPage: strings.cropNoPage,
              dropHint: strings.dropHint,
              dropNoPath: strings.dropNoPath,
              dropUnavailable: strings.dropUnavailable,
              revUndo: strings.revUndo,
              revRedo: strings.revRedo,
              revBoxMode: strings.revBoxMode,
              revBoxModeOn: strings.revBoxModeOn,
              revBoxHint: strings.revBoxHint,
              revBoxQuote: strings.revBoxQuote,
              revBoxClear: strings.revBoxClear,
              revBoxDone: strings.revBoxDone,
              revBuilding: strings.revBuilding,
              revBuildingPage: strings.revBuildingPage,
              revBuildingHint: strings.revBuildingHint,
              revLogTitle: strings.revLogTitle,
            });
            locale.register('sidebar-quote', 'en', {
              quote: 'Quote & ask',
              placeholder: 'Ask about this selection. Enter adds it to the composer',
              send: 'Add to composer',
              cancel: 'Cancel',
              stored: 'Added to the composer ✓',
              storedTrimmed: 'Added to the composer ✓ (the part over the limit was cut)',
              unavailable: 'The composer is unavailable right now',
              fishTitle: 'Optimize prompt (optional)',
              fishBusy: 'Optimizing…',
              fishWorking: 'Optimizing',
              fishPhasePlan: 'Finding the gaps',
              fishPhaseRewrite: 'Rewriting',
              fishChars: 'Generated',
              setTitle: 'Quotes & prompt optimizer',
              setShortcut: 'Alt+O starts an optimization',
              setShortcutHint: 'Turn it off to require the fish button, so a stray shortcut cannot start a run',
              setClarify: 'Ask me first when something is missing',
              setClarifyHint: 'Answering first makes the rewrite more accurate; "just write" uses what is already there and lets you confirm afterwards',
              setClarifyAsk: 'Ask me',
              setClarifyProceed: 'Just write',
              setNote: 'These preferences live in this window on this machine only; they do not sync to other devices.',
              verTitle: 'Check for updates',
              verCheck: 'Check',
              verChecking: 'Checking…',
              verNew: 'New version {remote} available (local {local}) — download from GitHub Releases and update manually.',
              verUpToDate: 'Up to date ({remote}).',
              verFail: 'Check failed: {msg}',
        verNoRelease: 'Repo {repo} has no release yet (GitHub repo not initialized or no release published)',
              fishAgain: 'Try another',
              fishQuotes: 'Quotes',
              fishQuotesTitle: 'Quotes in this draft',
              fishQuoteNoSource: '(source file not recorded)',
              fishJump: 'Back to the passage',
              fishJumpFailed: 'That passage is not in the document preview that is open now (you may have switched files)',
              fishWorkingHint: 'It looks for the gap first, then rewrites; usually 10-60 s. Cancel stops waiting and throws the answer away',
              fishCancelled: 'Stopped waiting (the model still finishes in the background, the answer is dropped)',
              fishCopy: 'Copy rewrite',
              fishCopied: 'Rewrite copied ✓',
              fishCopyFailed: 'Copy failed — select the text and copy it by hand',
              errSystemRole: 'The current model rejects the system role (gateway limit) even after the automatic retry; try another model',
              errGateway: 'The model gateway returned an error: ',
              errNetwork: 'Network or gateway interrupted; try again in a moment',
        fishWorking: 'Optimizing',
        fishPhasePlan: 'Finding the gaps',
        fishPhaseRewrite: 'Rewriting',
        fishChars: 'Generated',
        setTitle: 'Quotes & prompt optimizer',
        setShortcut: 'Alt+O starts an optimization',
        setShortcutHint: 'Turn it off to require the fish button, so a stray shortcut cannot start a run',
        setClarify: 'Ask me first when something is missing',
        setClarifyHint: 'Answering first makes the rewrite more accurate; "just write" uses what is already there and lets you confirm afterwards',
        setClarifyAsk: 'Ask me',
        setClarifyProceed: 'Just write',
        setTint: 'Tint the conversation\'s Quote text button',
        setTintHint: 'That button is shipped UI and its light surface blends into the page; turn this off to leave it untouched',
        setNote: 'These preferences live in this window on this machine only; they do not sync to other devices.',
        verTitle: 'Check for updates',
        verCheck: 'Check',
        verChecking: 'Checking…',
        verNew: 'New version {remote} available (local {local}) — download from GitHub Releases and update manually.',
        verUpToDate: 'Up to date ({remote}).',
        verFail: 'Check failed: {msg}',
        verNoRelease: 'Repo {repo} has no release yet (GitHub repo not initialized or no release published)',
        fishAgain: 'Try another',
        fishQuotes: 'Quotes',
        fishQuotesTitle: 'Quotes in this draft',
        fishQuoteNoSource: '(source file not recorded)',
        fishJump: 'Back to the passage',
        fishJumpFailed: 'That passage is not in the document preview that is open now (you may have switched files)',
        fishWorkingHint: 'It looks for the gap first, then rewrites; usually 10-60 s. Cancel stops waiting and throws the answer away',
        fishCancelled: 'Stopped waiting (the model still finishes in the background, the answer is dropped)',
        fishCopy: 'Copy rewrite',
        fishCopied: 'Rewrite copied ✓',
        fishCopyFailed: 'Copy failed — select the text and copy it by hand',
        errSystemRole: 'The current model rejects the system role (gateway limit) even after the automatic retry; try another model',
        errGateway: 'The model gateway returned an error: ',
        errNetwork: 'Network or gateway interrupted; try again in a moment',
              fishDone: 'Draft replaced with the optimized prompt (quotes stay read-only; ↩ reverts)',
              fishDonePlain: 'Draft replaced with the optimized prompt (quoted passages could not stay read-only; inserted as plain text)',
              undoTitle: 'Undo the optimization and restore my draft',
              undoDone: 'Original draft restored',
              fishEmpty: 'Write something first',
              fishFailed: 'Optimization failed',
              fishUnavailable: 'The host is not ready yet',
              fishAskTitle: 'A few things to confirm, or it would have to make them up',
              fishAnswerPlaceholder: 'Answer here; leave blank to skip this question',
              fishContinue: 'Rewrite with these answers',
              fishSkip: "Don't ask, just write",
              fishSkipHint: 'The model will mark what it filled in, and you can edit it in the preview',
              fishNeedAnswer: 'Answer at least one question, or choose “Don\'t ask, just write”',
              fishPreviewTitle: 'Rewrite (nothing is written to the composer until you accept)',
              fishChangesTitle: 'What changed / which gap it closes',
              fishShorter: 'Shorter',
              fishConcrete: 'More concrete',
              fishAccept: 'Write to composer',
              fishNoGap: 'This draft is already clear enough — the model found no gap worth closing (no change, not a failure)',
              fishDragHint: 'Drag the title bar to move this window',
              cropPill: 'Frame a picture',
              cropHint: 'Drag a box over the page to frame the picture you want changed',
              cropFailed: 'This area could not be captured (the page may still be rendering); try framing it again',
              cropUnavailable: '(the screenshot was not saved — use the page and area above to find it)',
              cropTooSmall: 'That box is too small — frame the whole picture and then release',
              cropNoPage: 'The box missed the page (it fell outside it or between pages); draw it on the page itself',
              dropHint: 'Release to open it in the sidebar',
              dropNoPath: 'This drop carried no real path (only the desktop app provides one); use the sidebar open button instead',
              dropUnavailable: 'Opening in the sidebar is unavailable, so this file cannot be opened here',
              revTitle: 'PPT Review',
              revEmpty: 'No render output yet. Run "make / edit PPT" once and rendered pages will appear here one by one',
              revStale: 'Manifest read failed, will retry shortly',
              revDeck: 'Current deck',
              revSave: 'Save notes to skill',
              revSaved: 'Notes saved ✓',
              revSaveFail: 'Save failed: ',
              revPages: ' pages',
              revVerdictKeep: 'Keep',
              revVerdictFix: 'Fix',
              revVerdictDelete: 'Drop',
              revVerdictQuestion: 'Question',
              revCommentHint: 'Write a note for this page (optional): what is wrong, what to change',
              revWatch: 'Auto-refresh every 1.5 s; rendered pages appear one by one',
              revUndo: 'Undo',
              revRedo: 'Redo',
              revBoxMode: 'Box-select',
              revBoxModeOn: 'Box-select on: drag a rectangle on the image; release to reference that region',
              revBoxHint: 'Drag to draw a box; release to reference it',
              revBoxQuote: 'Reference this region',
              revBoxClear: 'Clear box',
              revBoxDone: 'Region referenced; the note will carry its position',
revBuilding: 'Generating PPT… ({done}/{total} pages)',
revBuildingPage: 'Page {no} · {label}',
revBuildingHint: 'Building: pages appear here one by one; structure first, PNG export later',
revLogTitle: 'Building process',
            });
          }
          const translate = locale.bind('sidebar-quote');
          for (const key of Object.keys(strings)) {
            const translated = translate(key);
            if (translated && translated !== key) strings[key] = translated;
          }
        } catch (error) {
          console.error('[sidebar-quote] locale unavailable', error);
        }
      }

      // `remote.commands` is declared in the plugin's inject list, so the
      // service exists before apply runs; it is absent only for a non-owner
      // Peer, where the fish simply stays disabled.
      const commands = ctx.remote && ctx.remote.commands ? ctx.remote.commands : undefined;

      // Opening a path in the right sidebar is the shipped path's own call, so
      // a dropped file behaves exactly like a click on a link. When the service
      // is unreachable the fish says so instead of failing silently.
      const openInSidebar = (url) => {
        try {
          const sidebarRight = typeof ctx.get === 'function' ? ctx.get('sidebarRight') : undefined;
          if (!sidebarRight || typeof sidebarRight.openResource !== 'function') return false;
          sidebarRight.openResource(url);
          return true;
        } catch (error) {
          console.error('[sidebar-quote] sidebar open failed', error);
          return false;
        }
      };

      // ---- PPT 审阅（v1.0.14）：渲染页轮询 + 四档批注 + 落盘给 skill ----
      async function pickReviewSession() {
        try {
          const list = await (ctx.remote && ctx.remote.session ? ctx.remote.session.list({}) : null);
          const rows = list && list.ok && list.value && Array.isArray(list.value.sessions) ? list.value.sessions : [];
          for (const row of rows) {
            if (!row || row.blank || row.origin === 'subagent') continue;
            return row.id;
          }
        } catch (error) {}
        return null;
      }
      function usePptReview(sessionId, commandsApi) {
        const [snap, setSnap] = React.useState(null);
        const [missing, setMissing] = React.useState(false);
        const [sid, setSid] = React.useState(sessionId || null);
        React.useEffect(() => {
          if (sessionId) { setSid(sessionId); return undefined; }
          let alive0 = true;
          pickReviewSession().then((id) => { if (alive0) setSid(id); });
          return () => { alive0 = false; };
        }, [sessionId]);
        React.useEffect(() => {
          if (!commandsApi || !sid) return undefined;
          let alive = true;
          const tick = async () => {
            try {
              const result = await commandsApi.execute(sid, '/ppt-review-list ' + JSON.stringify({ reviewId: 'latest' }), []);
              if (!alive) return;
              const value = result && result.ok ? result.value : null;
              const cr = value && value.commandResult ? value.commandResult : null;
              if (!cr || cr.kind !== 'success') { if (alive) setMissing(true); return; }
              let data = null;
              try { data = JSON.parse(cr.text || '{}'); } catch (error) { data = null; }
              if (data && data.pages) { setSnap(data); setMissing(false); lastBuilding = !!(data.building); }
              else if (alive) setMissing(true);
            } catch (error) {
              if (alive) setMissing(true);
            }
          };
          tick();
          let timer = null;
          let lastBuilding = false;
          const schedule = () => {
            clearInterval(timer);
            const wait = lastBuilding ? 600 : 1500;
            timer = setInterval(async () => {
              await tick();
              schedule();
            }, wait);
          };
          // F30: adaptive polling — 600ms while building (page-by-page), 1500ms idle
          Promise.resolve(tick()).then(schedule);
          return () => { alive = false; clearInterval(timer); };
        }, [sid, commandsApi]);
        return { snap, missing, sid };
      }

      const PPT_VERDICTS = () => [
        { key: 'keep', label: strings.revVerdictKeep, color: '#2e7d32' },
        { key: 'fix', label: strings.revVerdictFix, color: '#e65100' },
        { key: 'delete', label: strings.revVerdictDelete, color: '#c62828' },
        { key: 'question', label: strings.revVerdictQuestion, color: '#6a1b9a' },
      ];
      const REV_NOTES_KEY = (sid) => 'sidebar-quote.ppt-notes.' + (sid || 'default');
      const REVIEW_PAD = { padding: '14px 16px', overflowY: 'auto', height: '100%', boxSizing: 'border-box' };

      function ReviewTab({ sessionId, commands: commandsApi }) {
        const { snap, missing, sid } = usePptReview(sessionId, commandsApi);
        const activeSid = sessionId || sid;
        const [notes, setNotes] = React.useState({});
        const [zoom, setZoom] = React.useState(null);
        const [saveState, setSaveState] = React.useState('');
        const [boxMode, setBoxMode] = React.useState(false);
        const [boxRect, setBoxRect] = React.useState(null);
        const pastRef = React.useRef([]);
        const futureRef = React.useRef([]);
        const coalesceRef = React.useRef(null);
        const imgWrapRef = React.useRef(null);
        const dragRef = React.useRef(null);
        const [, bumpHist] = React.useReducer((x) => x + 1, 0);
        React.useEffect(() => {
          if (!activeSid) return;
          let raw = {};
          try { raw = JSON.parse(localStorage.getItem(REV_NOTES_KEY(activeSid)) || '{}') || {}; } catch (error) {}
          setNotes(raw.notes && typeof raw.notes === 'object' ? raw.notes : {});
          pastRef.current = Array.isArray(raw.past) ? raw.past : [];
          futureRef.current = Array.isArray(raw.future) ? raw.future : [];
          coalesceRef.current = null;
          bumpHist();
        }, [activeSid]);
        const persistAll = (nextNotes, past, future) => {
          try { localStorage.setItem(REV_NOTES_KEY(activeSid), JSON.stringify({ notes: nextNotes, past, future })); } catch (error) {}
          bumpHist();
        };
        const writeNotes = (next, opts) => {
          const o = opts || {};
          const now = Date.now();
          const last = coalesceRef.current;
          const coalesce = !!(o.coalesceKey && last && last.coalesceKey === o.coalesceKey && (now - last.t) < 1200);
          if (!coalesce && next !== notes) {
            pastRef.current = pastRef.current.slice(-49).concat([notes]);
            futureRef.current = [];
          }
          coalesceRef.current = o.coalesceKey ? { t: now, coalesceKey: o.coalesceKey } : null;
          setNotes(next);
          persistAll(next, pastRef.current, futureRef.current);
        };
        const undo = () => {
          if (!pastRef.current.length) return;
          const prev = pastRef.current[pastRef.current.length - 1];
          const past = pastRef.current.slice(0, -1);
          const future = futureRef.current.concat([notes]);
          pastRef.current = past; futureRef.current = future; coalesceRef.current = null;
          setNotes(prev);
          persistAll(prev, past, future);
        };
        const redo = () => {
          if (!futureRef.current.length) return;
          const nextNotes = futureRef.current[futureRef.current.length - 1];
          const future = futureRef.current.slice(0, -1);
          const past = pastRef.current.concat([notes]);
          pastRef.current = past; futureRef.current = future; coalesceRef.current = null;
          setNotes(nextNotes);
          persistAll(nextNotes, past, future);
        };
        const setVerdict = (pageNo, verdict) => {
          const cur = notes[pageNo] || {};
          writeNotes({ ...notes, [pageNo]: { ...cur, verdict: cur.verdict === verdict ? null : verdict } });
        };
        const setComment = (pageNo, text) => {
          writeNotes({ ...notes, [pageNo]: { ...notes[pageNo] || {}, comment: text } }, { coalesceKey: 'c:' + pageNo });
        };
        const setBox = (pageNo, box) => {
          const cur = notes[pageNo] || {};
          writeNotes({ ...notes, [pageNo]: { ...cur, box: box || null } });
        };
        const save = async () => {
          if (!commandsApi) return;
          const pages = Object.keys(notes).map((k) => ({
            page: Number(k),
            verdict: notes[k].verdict || null,
            comment: notes[k].comment || '',
            box: notes[k].box || null,
          })).filter((x) => x.verdict || x.comment || x.box);
          try {
            const result = await commandsApi.execute(activeSid, '/save-ppt-notes ' + JSON.stringify({
              reviewId: 'latest', deckTitle: (snap && snap.deck) || '', pages,
            }), []);
            const value = result && result.ok ? result.value : null;
            const cr = value && value.commandResult ? value.commandResult : null;
            if (cr && cr.kind === 'success') {
              const out = JSON.parse(cr.text || '{}');
              setSaveState(strings.revSaved + ' ' + (out.path || ''));
            } else setSaveState(strings.revSaveFail + 'command 未成功');
          } catch (error) { setSaveState(strings.revSaveFail + String(error && error.message || error)); }
        };
        if (missing) return h('div', { style: REVIEW_PAD }, strings.revStale);
        if (!snap || !snap.pages || snap.pages.length === 0) {
          return h('div', { style: { ...REVIEW_PAD, color: LABEL_2, fontSize: '13px' } }, strings.revEmpty);
        }
        const count = Object.keys(notes).filter((k) => notes[k].verdict || notes[k].comment || notes[k].box).length;
        const fmtRev = (key, vars) => {
          let s = strings[key] != null ? String(strings[key]) : key;
          if (vars) { for (const name of Object.keys(vars)) s = s.split('{' + name + '}').join(String(vars[name])); }
          return s;
        };
        const buildingPages = (snap && snap.pages || []).filter((x) => x.building || !x.png);
        const buildDone = (snap && snap.pages || []).length - buildingPages.length;
        const pngUrl = (x) => {
          if (snap && snap.imgBase && snap.imgToken) {
            return snap.imgBase + '/p/' + x.page + '.png?t=' + snap.imgToken + '&r=' + (snap.reviewId || 'latest');
          }
          return 'file:///' + String(x.png || x).replace(/\\/g, '/');
        };
        const relPos = (e) => {
          const r = imgWrapRef.current.getBoundingClientRect();
          const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
          const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
          return { x, y };
        };
        const onBoxDown = (e) => {
          if (!boxMode || !zoom) return;
          e.preventDefault();
          const pnt = relPos(e);
          dragRef.current = { x0: pnt.x, y0: pnt.y };
          setBoxRect({ x: pnt.x, y: pnt.y, w: 0, h: 0 });
        };
        const onBoxMove = (e) => {
          if (!boxMode || !dragRef.current) return;
          const pnt = relPos(e);
          const d = dragRef.current;
          setBoxRect({ x: Math.min(d.x0, pnt.x), y: Math.min(d.y0, pnt.y), w: Math.abs(pnt.x - d.x0), h: Math.abs(pnt.y - d.y0) });
        };
        const onBoxUp = () => {
          if (!boxMode || !dragRef.current) return;
          dragRef.current = null;
          const r = boxRect;
          setBoxRect(null);
          if (r && r.w > 0.02 && r.h > 0.02) {
            setBox(zoom.page, { x: +r.x.toFixed(4), y: +r.y.toFixed(4), w: +r.w.toFixed(4), h: +r.h.toFixed(4) });
            setSaveState(strings.revBoxDone);
          }
        };
        const boxStyle = (b, dashed) => ({
          position: 'absolute', left: (b.x * 100) + '%', top: (b.y * 100) + '%',
          width: (b.w * 100) + '%', height: (b.h * 100) + '%',
          border: '2px ' + (dashed ? 'dashed' : 'solid') + ' #e65100', pointerEvents: 'none', boxSizing: 'border-box',
        });
        return h('div', { style: REVIEW_PAD }, [
          h('div', { key: 'head', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } }, [
            h('div', { key: 't', style: { fontSize: '13px', color: LABEL } },
              (strings.revDeck + '：' + ((snap && snap.deck) || '—') + ' · ' + (snap ? snap.slides : 0) + ' ' + strings.revPages)),
            h('div', { key: 'btns', style: { display: 'flex', gap: '6px' } }, [
              h('button', {
                key: 'undo', onClick: undo, disabled: pastRef.current.length === 0, title: strings.revUndo,
                style: { border: '1px solid ' + BORDER, borderRadius: '6px', background: pastRef.current.length ? '#fff' : 'transparent', color: pastRef.current.length ? LABEL : LABEL_2, padding: '5px 10px', fontSize: '12px', cursor: pastRef.current.length ? 'pointer' : 'default' },
              }, '↶ ' + strings.revUndo),
              h('button', {
                key: 'redo', onClick: redo, disabled: futureRef.current.length === 0, title: strings.revRedo,
                style: { border: '1px solid ' + BORDER, borderRadius: '6px', background: futureRef.current.length ? '#fff' : 'transparent', color: futureRef.current.length ? LABEL : LABEL_2, padding: '5px 10px', fontSize: '12px', cursor: futureRef.current.length ? 'pointer' : 'default' },
              }, strings.revRedo + ' ↷'),
              h('button', {
                key: 'save', onClick: save, disabled: !commandsApi || count === 0,
                style: { border: '1px solid ' + BORDER, borderRadius: '6px', background: count ? '#1f4e79' : 'transparent', color: count ? '#fff' : LABEL_2, padding: '5px 12px', fontSize: '12px', cursor: count ? 'pointer' : 'default' },
              }, strings.revSave + (count ? '（' + count + '）' : '')),
            ]),
          ]),
          saveState ? h('div', { key: 'sv', style: { fontSize: '12px', color: '#2e7d32', marginBottom: '8px' } }, saveState) : null,
          h('div', { key: 'hint', style: { fontSize: '11.5px', color: LABEL_2, marginBottom: '10px' } }, strings.revWatch),
          (snap && snap.building) ? h('div', { key: 'bld', style: { display: 'flex', alignItems: 'center', gap: '8px', background: '#fff7ed', border: '1px solid #fdba74', borderRadius: '8px', padding: '8px 12px', marginBottom: '10px', color: '#9a3412', fontSize: '12.5px' } }, [
            h('span', { key: 'dot', style: { width: '8px', height: '8px', borderRadius: '50%', background: '#ea580c', display: 'inline-block', animation: 'sq-pulse 1.2s ease-in-out infinite' } }),
            h('span', { key: 'txt' }, fmtRev('revBuilding', { done: String(buildDone), total: String(snap.slides || (snap.pages || []).length) })),
          ]) : null,
          (snap && snap.building && Array.isArray(snap.log) && snap.log.length) ? h('div', { key: 'proc', style: { background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 12px', marginBottom: '10px', maxHeight: '150px', overflowY: 'auto' } }, [
            h('div', { key: 'pt', style: { fontSize: '11px', fontWeight: 600, color: '#475569', marginBottom: '4px' } }, strings.revLogTitle),
            ...snap.log.slice(-12).map((row, ri) => h('div', { key: 'lg' + ri, style: { fontSize: '11px', color: '#64748b', lineHeight: '1.5', fontFamily: 'monospace' } },
              '[' + (row.t || '') + '] ' + (row.msg || ''))),
          ]) : null,
          h('div', { key: 'grid', style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' } },
            (snap.pages || []).map((pg) => {
              const n = notes[pg.page] || {};
              const v = PPT_VERDICTS().find((x) => x.key === n.verdict);
              if (pg.building || !pg.png) {
                return h('div', {
                  key: String(pg.page),
                  style: { border: '1px dashed #fdba74', borderRadius: '8px', overflow: 'hidden', background: '#fff7ed' },
                }, [
                  h('div', {
                    key: 'ph',
                    style: { width: '100%', aspectRatio: '16 / 9', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', color: '#9a3412' },
                  }, [
                    h('span', { key: 'no', style: { fontSize: '18px', fontWeight: 600, opacity: 0.85 } }, 'p' + pg.page),
                    h('span', { key: 'lb', style: { fontSize: '11.5px', padding: '0 8px', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' } }, pg.label || ('p' + pg.page)),
                    h('span', { key: 'st', style: { fontSize: '10.5px', opacity: 0.75 } }, strings.revBuildingHint),
                  ]),
                ]);
              }
              return h('div', {
                key: String(pg.page),
                style: { border: '1px solid ' + (v ? v.color : BORDER), borderRadius: '8px', overflow: 'hidden', background: '#fff', cursor: 'zoom-in' },
                onClick: () => { setZoom(pg); setBoxMode(false); setBoxRect(null); dragRef.current = null; },
              }, [
                h('img', {
                  key: 'img', src: pngUrl(pg.png), alt: 'p' + pg.page,
                  style: { display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' },
                }),
                h('div', { key: 'bar', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 6px' } }, [
                  h('span', { key: 'no', style: { fontSize: '12px', color: LABEL } }, 'p' + pg.page + (n.box ? ' ▢' : '') + ((pg.errors && pg.errors.length) ? ' ⚠' + pg.errors.length : '')),
                  h('span', { key: 'v', style: { fontSize: '11px', color: v ? v.color : LABEL_2 } }, v ? v.label : ''),
                ]),
              ]);
            })),
          zoom ? h('div', {
            key: 'zoom', style: { position: 'fixed', inset: 0, background: 'rgba(20,24,32,0.72)', zIndex: 2147483000, display: 'flex', alignItems: 'center', justifyContent: 'center' },
            onClick: () => { setZoom(null); setBoxMode(false); setBoxRect(null); dragRef.current = null; },
          }, [
            h('div', {
              key: 'card', style: { background: '#fff', borderRadius: '10px', padding: '14px', maxWidth: '86vw', maxHeight: '88vh', display: 'flex', flexDirection: 'column', gap: '10px' },
              onClick: (e) => e.stopPropagation(),
            }, [
              h('div', { key: 'zt', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } }, [
                h('div', { key: 'ttl', style: { fontSize: '14px', fontWeight: 600, color: LABEL } }, 'p' + zoom.page + ((notes[zoom.page] || {}).box ? ' ▢' : '')),
                h('button', {
                  key: 'bm', onClick: () => { setBoxMode(!boxMode); setBoxRect(null); dragRef.current = null; },
                  style: { border: '1px solid ' + (boxMode ? '#e65100' : BORDER), borderRadius: '6px', padding: '4px 10px', fontSize: '12px', background: boxMode ? '#e65100' : '#fff', color: boxMode ? '#fff' : LABEL, cursor: 'pointer' },
                }, '▭ ' + strings.revBoxMode),
              ]),
              boxMode ? h('div', { key: 'bh', style: { fontSize: '11.5px', color: '#e65100' } }, strings.revBoxModeOn) : null,
              h('div', {
                key: 'wrap', ref: imgWrapRef,
                style: { position: 'relative', display: 'inline-block', alignSelf: 'center', cursor: boxMode ? 'crosshair' : 'default', userSelect: 'none' },
                onMouseDown: onBoxDown, onMouseMove: onBoxMove, onMouseUp: onBoxUp, onMouseLeave: onBoxUp,
              }, [
                h('img', { key: 'zi', src: pngUrl(zoom.png), alt: 'p' + zoom.page, draggable: false, style: { maxWidth: '78vw', maxHeight: '58vh', objectFit: 'contain', display: 'block' } }),
                (notes[zoom.page] || {}).box ? h('div', { key: 'cb', style: boxStyle(notes[zoom.page].box, false) }) : null,
                boxRect ? h('div', { key: 'db', style: boxStyle(boxRect, true) }) : null,
              ]),
              (notes[zoom.page] || {}).box && !boxMode ? h('div', { key: 'bxbtns', style: { display: 'flex', gap: '6px', alignItems: 'center' } }, [
                h('span', { key: 'bxy', style: { fontSize: '11.5px', color: LABEL_2 } },
                  'x=' + notes[zoom.page].box.x + ' y=' + notes[zoom.page].box.y + ' w=' + notes[zoom.page].box.w + ' h=' + notes[zoom.page].box.h),
                h('button', {
                  key: 'bclr', onClick: () => setBox(zoom.page, null),
                  style: { border: '1px solid ' + BORDER, borderRadius: '6px', padding: '4px 10px', fontSize: '12px', background: '#fff', color: LABEL, cursor: 'pointer' },
                }, strings.revBoxClear),
              ]) : null,
              h('div', { key: 'vb', style: { display: 'flex', gap: '6px' } },
                PPT_VERDICTS().map((v) => {
                  const n = notes[zoom.page] || {};
                  const on = n.verdict === v.key;
                  return h('button', {
                    key: v.key, onClick: () => setVerdict(zoom.page, v.key),
                    style: { border: '1px solid ' + (on ? v.color : BORDER), borderRadius: '6px', padding: '4px 10px', fontSize: '12px', background: on ? v.color : '#fff', color: on ? '#fff' : LABEL, cursor: 'pointer' },
                  }, v.label);
                })),
              h('textarea', {
                key: 'zc', value: (notes[zoom.page] || {}).comment || '',
                placeholder: strings.revCommentHint,
                onChange: (e) => setComment(zoom.page, e.target.value),
                style: { border: '1px solid ' + BORDER, borderRadius: '6px', padding: '8px', fontSize: '12.5px', minHeight: '64px', resize: 'vertical', fontFamily: 'inherit' },
              }),
            ]),
          ]) : null,
        ]);
      }

      const SettingsPanel = () => {
        const [current, setCurrent] = React.useState(() => readSettings());
        const [verState, setVerState] = React.useState({ busy: false, msg: null });
        // Merge against storage, not this render's snapshot: one change must not
        // roll back another control that was flipped since the last render.
        const update = (patch) => setCurrent(saveSettings({ ...readSettings(), ...patch }));
        const fmt = (key, vars) => {
          let s = strings[key] != null ? String(strings[key]) : key;
          if (vars) {
            for (const name of Object.keys(vars)) {
              s = s.split('{' + name + '}').join(String(vars[name]));
            }
          }
          return s;
        };
        const cmpVer = (a, b) => {
          const pa = String(a || '0').split('.').map((x) => parseInt(x, 10) || 0);
          const pb = String(b || '0').split('.').map((x) => parseInt(x, 10) || 0);
          for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
            const d = (pa[i] || 0) - (pb[i] || 0);
            if (d !== 0) return d;
          }
          return 0;
        };
        const onVersion = async () => {
          setVerState({ busy: true, msg: null });
          try {
            if (!commands || typeof commands.execute !== 'function') throw new Error('commands unavailable');
            // Settings tab carries no session scope; session/list is a plain remote
            // and gives us a session id to execute the internal command against.
            const list = await (ctx.remote && ctx.remote.session ? ctx.remote.session.list({}) : null);
            const rows = list && list.ok && list.value && Array.isArray(list.value.sessions) ? list.value.sessions : [];
            let sessionId = null;
            for (const row of rows) {
              if (!row || row.blank || row.origin === 'subagent') continue;
              if (!sessionId || (row.updatedAt || 0) > 0) { sessionId = row.id; break; }
            }
            if (!sessionId) throw new Error('没有可用会话');
            // Network happens HOST-side (check:true → node:https): the webview
            // renderer cannot fetch api.github.com ('Failed to fetch').
            const line = '/quote-version ' + JSON.stringify({ check: true });
            const result = await commands.execute(sessionId, line, []);
            const value = result && result.ok ? result.value : null;
            const commandResult = value && value.commandResult ? value.commandResult : null;
            if (!commandResult || commandResult.kind !== 'success') throw new Error('quote-version failed');
            const cfg = JSON.parse(commandResult.text);
            if (cfg.noRelease) throw new Error(fmt('verNoRelease', { repo: cfg.repo }));
            const remoteV = cfg.remote;
            const localV = cfg.version || '0';
            const isNew = cmpVer(remoteV, localV) > 0;
            setVerState({ busy: false, msg: fmt(isNew ? 'verNew' : 'verUpToDate', { remote: remoteV, local: localV }) });
          } catch (error) {
            setVerState({ busy: false, msg: fmt('verFail', { msg: String(error && error.message ? error.message : error) }) });
          }
        };
        const row = (key, label, hint, control) => h('div', {
          key,
          style: {
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '16px',
            padding: '10px 0',
            borderBottom: `1px solid ${BORDER}`,
          },
        }, [
          h('div', { key: 'label', style: { display: 'flex', flexDirection: 'column', gap: '2px' } }, [
            h('span', { key: 'name', style: { fontSize: '13px', color: LABEL } }, label),
            hint ? h('span', { key: 'hint', style: { fontSize: '11.5px', color: LABEL_2, lineHeight: 1.45 } }, hint) : null,
          ]),
          h('div', { key: 'control', style: { flex: 'none', paddingTop: '1px' } }, control),
        ]);
        return h('div', {
          style: { display: 'flex', flexDirection: 'column', gap: '2px', padding: '4px 0', maxWidth: '620px' },
        }, [
          row('shortcut', strings.setShortcut, strings.setShortcutHint,
            h('input', {
              key: 'input',
              type: 'checkbox',
              checked: current.shortcut !== false,
              onChange: (event) => update({ shortcut: Boolean(event.target.checked) }),
            })),
          row('tintHostQuote', strings.setTint, strings.setTintHint,
            h('input', {
              key: 'input',
              type: 'checkbox',
              checked: current.tintHostQuote !== false,
              onChange: (event) => update({ tintHostQuote: Boolean(event.target.checked) }),
            })),
          row('clarify', strings.setClarify, strings.setClarifyHint,
            h('select', {
              key: 'input',
              value: current.clarify === 'proceed' ? 'proceed' : 'ask',
              onChange: (event) => update({ clarify: event.target.value === 'proceed' ? 'proceed' : 'ask' }),
              style: { fontFamily: 'inherit', fontSize: '12.5px' },
            }, [
              h('option', { key: 'ask', value: 'ask' }, strings.setClarifyAsk),
              h('option', { key: 'proceed', value: 'proceed' }, strings.setClarifyProceed),
            ])),
          row('version', strings.verTitle, verState.msg,
            h('button', {
              key: 'btn',
              onClick: onVersion,
              disabled: verState.busy,
              style: {
                fontFamily: 'inherit',
                fontSize: '12.5px',
                padding: '4px 12px',
                borderRadius: '6px',
                border: `1px solid ${BORDER}`,
                background: 'transparent',
                color: LABEL,
                cursor: verState.busy ? 'default' : 'pointer',
              },
            }, verState.busy ? strings.verChecking : strings.verCheck)),
          h('div', { key: 'note', style: { ...META_LABEL_STYLE, marginTop: '10px' } }, strings.setNote),
        ]);
      };

      const Fish = (props) => h(PromptFish, { ...props, commands, strings, openInSidebar });

      const Selection = () => h(QuoteSelection, { strings });

      const safeInject = (key, register) => {
        try {
          return ctx.slots.inject(key, register);
        } catch (error) {
          console.error(`[sidebar-quote] slot "${key}" unavailable`, error);
          return undefined;
        }
      };

      safeInject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'sidebar-quote.bubble',
        order: 50,
        label: strings.quote,
      }, Selection));

      safeInject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock',
        id: 'sidebar-quote.bridge',
        order: 90,
        label: strings.quote,
      }, (props) => h(QuoteBridge, { ...props, commands, strings })));

      // Re-applied whenever the preference changes; the cleanup stops the observer.
      try {
        const startTint = () => {
          const cleanup = tintHostQuotePills(readSettings().tintHostQuote);
          const stop = () => { if (typeof cleanup === 'function') cleanup(); };
          if (typeof window !== 'undefined' && window && typeof window.addEventListener === 'function') {
            window.addEventListener(SETTINGS_EVENT, stop);
          }
          return () => {
            stop();
            if (typeof window !== 'undefined' && window && typeof window.removeEventListener === 'function') {
              window.removeEventListener(SETTINGS_EVENT, stop);
            }
          };
        };
        if (typeof ctx.effect === 'function') ctx.effect(startTint);
        else startTint();
      } catch (error) {
        console.error('[sidebar-quote] host quote tint unavailable', error);
      }

      safeInject('settings.plugins.tab', () => ctx.slots.register({
        name: 'settings.plugins.tab',
        id: 'sidebar-quote.settings',
        order: 60,
        label: strings.setTitle,
      }, SettingsPanel));
      ctx.slots.register({
        name: 'settings.plugins.tab',
        id: 'sidebar-quote.ppt-review',
        order: 55,
        label: strings.revTitle,
      }, (props) => h(ReviewTab, { ...props, key: 'pptReviewTab', commands }));

      safeInject('conversation.input.right', () => ctx.slots.register({
        name: 'conversation.input.right',
        id: 'sidebar-quote.prompt-fish',
        order: 20,
        label: strings.fishTitle,
      }, Fish));
    }

    // Activation must never fail: a broken auxiliary surface would otherwise
    // abort the whole Web boot.
    function apply(ctx) {
      try {
        applyInner(ctx);
      } catch (error) {
        console.error('[sidebar-quote] activation failed', error);
      }
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.commands'],
      apply,
    };
  },
});
