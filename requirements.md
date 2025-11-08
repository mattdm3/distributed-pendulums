# Simple Pendulum 

A REST interface will allow you

1) set up an initial angular offset, a mass, a string length (or other settings of your choice). 

2) read the last coordinates, such as to be able to represent the pendulum in a
UI, in an external process. The rate of simulation may be higher than the rate of visualization.

3) Run 5 instances of the simple pendulum node.js process, each on its own tcp port. 


CONFIGURATION SHOULD 
1) tell each node who are their immediate neighbours.

UI Should: 
1) Have one UI process, displaying in the web browser the five pendulums. 

2) Allow the user to configure the pendulums (starting angle, mass, length, or anything else you have chosen)  

3) Expose a canvas where the user could drag and drop the pendulum in their desired start position. 

4) All the resulting parameters of that "configuration" would be transferred in JSON format to the REST API.

5) expose some simulation controls (start, pause, stop), 

6) periodically poll the 5 pendulum instances (using a HTTP client) to display them. A refresh rate of a few frames per second is fine. 

DURING SIMULATION
1) each pendulum node should watch the position of its immediate neighbours periodically (via REST). 

2) Whenever they come "too close" (threshold is at your discretion), send a STOP message using a "guaranteed delivery" communication channel like MQTT, to all 5 instances. 

3) Upon reception of STOP, each instance stops moving immediately, and waits for 5 seconds before sending RESTART on the same channel. 

4) Once all 5 instances have received all 5 distinct RESTART messages, all will restart moving, jumping back to their original position.


OBJECTIVES/REQUIREMENTS: 
1) propose improvements or architectural changes when they lead to a cleaner or more reliable solution. 
2) The only firm requirement is preserving a guaranteed-delivery communication channel between pendulum instances.
