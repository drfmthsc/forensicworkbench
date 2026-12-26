// Text © 2026 Dr Harvinder Singh Chhabra, CC BY-NC-ND 4.0
// What each label says when it is tapped. One list per step, in the same order as lb in steps.js.
// [explanation, parts of the model that light up, radius of the lit area in metres (left out = the whole part)]
export const INFO=[
[
['These veins run deep between the muscles, beside the arteries. Walking squeezes them and pushes the blood upwards. Most clots that reach the lungs start here.',['v_pt','v_fib','v_pop','v_fem']],
['Vena cava inferior. The widest vein of the body. It carries blood from both legs and the belly up to the heart, so a loose clot passes through it easily.',['trunkV'],.17],
['The right side receives used blood from the body and pumps it to the lungs. A clot from the leg must pass through it.',['ra','rv']],
['These arteries carry blood from the heart to the lungs. They get narrower at every branch, and this is where the clot gets stuck.',['paOut','paBr']]
],[
['A broad, flat muscle deep in the calf. It works as a pump: each squeeze pushes blood out of the veins inside it. In a person lying still, the pump stops.',['soleus']],
['Thrombus means a clot formed inside a vessel during life. This one lies in a vein inside the soleus, where slow blood lets it grow layer by layer.',['worm']],
['Runs down the inner side of the leg, behind the tibia (shin bone). Soleal veins empty into it, so a clot can grow out of the muscle and into this vein.',['v_pt']],
['Runs beside the fibula, the thin outer bone of the leg. Soleal veins drain into it too, so it is opened along with the posterior tibial vein.',['v_fib']],
['Lies behind the knee. The deep veins of the calf join to form it. A clot that has grown this far is large enough to be dangerous.',['v_pop']]
],[
['This end is stuck to the vein wall. It is the oldest part of the clot, and it can stay behind in the calf even after the rest has broken off.',['worm'],.03],
['The clot has now grown into the main vein behind the knee. This is called proximal extension: growth towards the heart.',['v_pop']],
['The newest part of the clot. It floats in the flowing blood and is not stuck to the wall, so it is the part that can break off.',['worm'],.045],
['The main deep vein of the thigh, the upward continuation of the popliteal vein. A clot here is wide and long, and can block a large lung artery.',['v_fem']]
],[
['The femoral vein takes this name once it passes under the inguinal ligament at the groin.',['trunkV'],.05],
['Formed where the external and internal iliac veins join, in the pelvis. The right and left common iliac veins then join to form the inferior vena cava.',['trunkV'],.035],
['The clot is now in the widest vein of the body. Nothing here is narrow enough to stop it before the heart.',['trunkV'],.10],
['Embolus means a clot that has broken loose and is travelling. While it was fixed in the leg, it was a thrombus.',['worm']]
],[
['The first chamber the clot enters. Blood from the whole body arrives here through the two venae cavae.',['ra']],
['The pumping chamber on the right side. Its wall is thin, because it normally pumps only against the low pressure of the lungs.',['rv']],
['The single large artery that leaves the right ventricle. It divides into a right and a left branch, one for each lung.',['paOut'],.035],
['Long and soft, so it can fold on itself as the heart beats. That is why an embolus found at autopsy may look coiled.',['worm']]
],[
['It sits across the division of the pulmonary trunk, like a rider on a saddle, with one end in each artery. It can cut off blood to both lungs at once.',['emb']],
['Carries blood to the right lung. It passes behind the ascending aorta, so part of it is hidden from the front.',['paOut'],.032],
['Carries blood to the left lung. It arches over the left main bronchus.',['paOut'],.032],
['A smaller piece has travelled further and blocked one branch. The rest of the lung still gets blood, so a single small embolus may not kill.',['brC'],.06],
['Pushing against a blocked artery, the chamber stretches and its wall becomes tense. This is acute right ventricular dilatation.',['rv']]
],[
['Swollen because blood cannot drain out past the clot. Fluid leaks into the tissues, and this is called oedema.',['legSkin']],
['The normal side is the control. Without its figure, the measurement on the swollen side has little meaning.',['tapeL']],
['Measure both legs at the same distance below the knee and note that distance. The two figures can then be compared fairly.',['tapeR','tapeL']]
],[
['The fibrous sac around the heart. Any blood or fluid inside it is measured before the heart is handled.',['peri']],
['It forms most of the front of the heart, so a stretched right ventricle is seen as soon as the sac is opened.',['rv']],
['It rises from the right ventricle and runs up and to the left. This is the vessel to be opened next.',['paOut'],.03],
['It has three lobes: upper, middle and lower. Look at the surface for any dark, firm, raised area that suggests an infarct.',['lsR','lmR','liR']],
['It has two lobes: upper and lower. Both lungs are examined, because emboli are often found on both sides.',['lsL','liL']]
],[
['Opened along its front wall while the heart is still in the chest. An embolus lying here can be seen before anything is moved.',['paOut'],.03],
['It lies loose across the division, and is not stuck to the artery wall if it is fresh. Record its length and thickness.',['emb']],
['The cut is carried along this artery with scissors, towards the left lung.',['paOut'],.032],
['The cut is carried behind the aorta towards the right lung. An embolus can hide in this covered part.',['paOut'],.032],
['Drawn see-through here only to show what lies behind it. In a real body it covers the start of the right pulmonary artery.',['aorta'],.05]
],[
['The same opening, now made on the board. There is more room, and the cut can be followed right into the lung.',['paOut'],.03],
['It can slip out when the block is lifted. That is why many pathologists look inside the trunk first, in the chest.',['emb']],
['The scissors follow the artery down to the lower lobe. Emboli lodge here often, because the lower lobes receive more blood.',['brC'],.05],
['Trace the left side too, even when the right side has already shown an embolus. The number and spread of emboli matter.',['brC'],.05],
['Drawn see-through here only so that the branch arteries can be followed.',['lsL','liL','lsR','lmR','liR','lv','la']]
],[
['In cross-section the right ventricle is a thin crescent, wrapped around the left. Pressure is low here, so its wall is thin.'],
['Round, because the pressure inside it is higher than in the right ventricle. The septum therefore curves towards the right.'],
['It has stretched to hold the blood it cannot push out. The chamber may be larger than the left ventricle.'],
['The septum is the wall between the two ventricles. When pressure rises on the right, it flattens and moves towards the left.'],
['Flattened on one side by the septum, so the round shape becomes a D. The left ventricle now fills poorly and pumps out less blood.']
],[
['The wide side of the wedge lies on the pleura, the outer covering of the lung. The lung beyond the blocked artery has died, and blood has seeped into it.'],
['The narrow end points towards the hilum, the root of the lung. Follow it and the blocked artery is found.'],
['This is the cause of the infarct. Showing the embolus and the infarct together links one to the other.'],
['Infarcts are less common here, because less blood, and so fewer emboli, reach the upper lobe.'],
['A small lobe found only on the right side. This one is normal, so its colour can be compared with the infarct.'],
['The same wedge is seen on the other cut surface. A true infarct has depth, so both halves show it.']
],[
['The hollow behind the knee. The popliteal vein, the popliteal artery and the tibial nerve pass through it.',['legSkin'],.05],
['It goes through skin and fat only. A deeper cut could open a vein and push the clot out of place.',['inc']],
['The thick cord felt just above the heel, also called the Achilles tendon. The incision ends here.',['ten','stub']]
],[
['The inner head of the calf muscle. It usually reaches a little lower than the outer head.',['gastM']],
['The outer head of the calf muscle. Both heads cross the knee and lie on top of the soleus.',['gastL']],
['Tendo calcaneus. It joins the gastrocnemius and soleus to the heel bone. Cutting it lets both muscles be turned up together.',['ten']],
['Skin and subcutaneous fat, turned back as one layer. Bruises that were not visible outside may be seen on its inner side.',['legFat']],
['It lies between the two heads of the gastrocnemius. Follow it down and it leads to the deep veins of the calf.',['v_pop']]
],[
['Lifted as one sheet with the tendon. The soleal veins are inside this sheet, so it is kept for slicing.',['gastM','gastL','soleus','ten']],
['The deep veins of the calf come together to form this vein. Press it gently: a clot feels like a firm cord.',['v_pop']],
['It lies on the inner side, beside its artery and the tibial nerve. In life it is usually a pair of veins, drawn here as one.',['v_pt']],
['It lies on the outer side, close to the fibula. It is easy to miss, because muscle often covers it.',['v_fib']],
['A pale, solid cord. It runs with the vessels and has no channel inside, so it is not mistaken for a vein once it is cut.',['nerve']],
['The short piece left on the heel bone. The cut is made here so that the whole muscle can be lifted.',['stub']]
],[
['Opened along its length, so the clot is seen where it lies. A cross-cut alone would show only one point.',['v_pop']],
['Stuck to the wall here. With time, cells grow into the clot from the wall and fix it. This is called organisation, and it happens only during life.',['legClot'],.07],
['Both calf veins are opened. A clot may be present in one and absent in the other.',['v_fib']],
['Cut across so that the small veins inside the muscle are seen end-on.'],
['A dark plug in a small vein. It may be the first clot, from which the larger one grew.']
],[
['The upper muscle, nearer the skin. Its own veins can also hold clots, so look at them in each slice.'],
['An open ring with nothing inside. This is the normal look, and the other veins are compared with it.'],
['A small dark plug inside the muscle. It would be missed if only the large veins were opened.'],
['The clot fills the vein completely. Count the slices that show it to work out its length.'],
['The same dark plug in slice after slice means one long clot, not several small ones.'],
['The deeper muscle. By this level the slices are nearer the ankle, and the muscle becomes thinner.']
],[
['Dull and ridged, because it was built layer by layer in flowing blood. It is firm and crumbles when broken.'],
['Pale lines of platelets and fibrin alternate with dark lines of red cells. They form only when blood is flowing, which means during life.'],
['Smooth, wet and elastic, like jelly. It set in still blood after death and slides out of the vessel easily.'],
['Red cells sink before the blood sets, and the clear yellow plasma is left on top. This is called chicken-fat clot.'],
['The red cells settle in the lower part and give a dark, soft layer. This is called currant-jelly clot.']
],[
['Where the clot formed. Record which vein, which side, and whether the clot was stuck to the wall.',['v_pt','v_fib']],
['The path the clot took. It may be empty at autopsy, because the clot has already passed through.',['trunkV'],.17],
['Where the clot stopped. Record its length and thickness, and compare its width with the leg veins.',['emb']],
['What the clot did. A stretched right ventricle shows that the heart was pushing against a block.',['rv']]
]];
