def stack():
    self.queue = queue()

    
    def push(item):
        self.queue.push(item)
    def pop():
        self.queue.reverse()
        k = self.queue.pop()
        self.queue.reverse()
        return k
    def top():
        self.queue.reverse()
        k = self.queue[0]
        self.queue.reverse()
        return k
    def reverse():
        queue_list = []
        for i in range(len(self.queue)):
            queue_list.append(self.queue.pop())
        queue_list.reverse()
        self.queue = queue(queue_list)

             
            
                        
                        
    
    
    
        
